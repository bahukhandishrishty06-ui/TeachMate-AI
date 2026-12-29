import type { VercelRequest, VercelResponse } from '@vercel/node';
import { z } from 'zod';
import { handleApiError, methodNotAllowed, sendJson } from './_lib/http.js';
import { recalculateDocumentMarks } from './_lib/marks.js';
import { saveDocumentSchema } from './_lib/schemas.js';
import { getSupabaseAdmin } from './_lib/supabaseAdmin.js';
import { resolveTeacherId } from './_lib/workspace.js';

const uuidSchema = z.string().uuid();

async function fetchFullDocument(teacherId: string, documentId: string) {
  const supabase = getSupabaseAdmin();

  const { data: doc, error: docError } = await supabase
    .from('documents')
    .select('*')
    .eq('id', documentId)
    .eq('teacher_id', teacherId)
    .maybeSingle();

  if (docError) throw docError;
  if (!doc) return null;

  const { data: sections, error: secError } = await supabase
    .from('document_sections')
    .select('*')
    .eq('document_id', documentId)
    .eq('teacher_id', teacherId)
    .order('sort_order', { ascending: true });

  if (secError) throw secError;

  const { data: questions, error: qError } = await supabase
    .from('document_questions')
    .select('*')
    .eq('document_id', documentId)
    .eq('teacher_id', teacherId)
    .order('sort_order', { ascending: true });

  if (qError) throw qError;

  const sectionsWithQuestions = (sections ?? []).map((sec) => ({
    ...sec,
    questions: (questions ?? []).filter((q) => q.section_id === sec.id),
  }));

  return { ...doc, sections: sectionsWithQuestions };
}

async function replaceSectionsAndQuestions(
  teacherId: string,
  documentId: string,
  sections: z.infer<typeof saveDocumentSchema>['sections'],
) {
  const supabase = getSupabaseAdmin();
  const { sections: computedSections, totalMarks } = recalculateDocumentMarks(sections);

  // Clear old sections (cascades to questions) before inserting updated tree
  const { error: deleteError } = await supabase
    .from('document_sections')
    .delete()
    .eq('document_id', documentId)
    .eq('teacher_id', teacherId);

  if (deleteError) throw deleteError;

  for (let sIdx = 0; sIdx < computedSections.length; sIdx += 1) {
    const sec = computedSections[sIdx];
    const { data: insertedSec, error: secError } = await supabase
      .from('document_sections')
      .insert({
        document_id: documentId,
        teacher_id: teacherId,
        sort_order: sIdx,
        title_en: sec.title_en,
        title_hi: sec.title_hi ?? null,
        instructions_en: sec.instructions_en ?? null,
        instructions_hi: sec.instructions_hi ?? null,
        section_marks: sec.section_marks,
      })
      .select('id')
      .single();

    if (secError) throw secError;

    if (sec.questions.length > 0) {
      const rows = sec.questions.map((q, qIdx) => ({
        section_id: insertedSec.id,
        document_id: documentId,
        teacher_id: teacherId,
        source_bank_id: q.source_bank_id ?? null,
        sort_order: qIdx,
        question_type: q.question_type,
        prompt_en: q.prompt_en,
        prompt_hi: q.prompt_hi ?? null,
        payload: q.payload ?? {},
        answer_en: q.answer_en ?? null,
        answer_hi: q.answer_hi ?? null,
        marking_scheme: q.marking_scheme ?? [],
        marks: q.marks,
        difficulty: q.difficulty,
      }));

      const { error: qInsertError } = await supabase.from('document_questions').insert(rows);
      if (qInsertError) throw qInsertError;
    }
  }

  return totalMarks;
}

export default async function handler(req: VercelRequest, res: VercelResponse): Promise<void> {
  try {
    const teacherId = await resolveTeacherId();
    const supabase = getSupabaseAdmin();
    const idParam = typeof req.query.id === 'string' ? req.query.id : undefined;

    if (req.method === 'GET') {
      if (idParam) {
        const docId = uuidSchema.parse(idParam);
        const doc = await fetchFullDocument(teacherId, docId);
        if (!doc) {
          sendJson(res, 404, { error: 'Document not found' });
          return;
        }
        sendJson(res, 200, { document: doc });
        return;
      }

      let query = supabase
        .from('documents')
        .select(
          'id, parent_document_id, set_label, title, doc_type, class_level, subject, topic, language, difficulty, total_marks, status, created_at, updated_at',
        )
        .eq('teacher_id', teacherId)
        .order('updated_at', { ascending: false })
        .limit(100);

      if (typeof req.query.class_level === 'string' && req.query.class_level) {
        query = query.eq('class_level', req.query.class_level);
      }
      if (typeof req.query.doc_type === 'string' && req.query.doc_type) {
        query = query.eq('doc_type', req.query.doc_type);
      }

      const { data, error } = await query;
      if (error) throw error;
      sendJson(res, 200, { documents: data ?? [] });
      return;
    }

    if (req.method === 'POST') {
      const parsed = saveDocumentSchema.parse(req.body ?? {});
      const { totalMarks } = recalculateDocumentMarks(parsed.sections);

      const { data: created, error: createError } = await supabase
        .from('documents')
        .insert({
          teacher_id: teacherId,
          parent_document_id: parsed.parent_document_id ?? null,
          set_label: parsed.set_label ?? null,
          title: parsed.title,
          doc_type: parsed.doc_type,
          class_level: parsed.class_level,
          subject: parsed.subject,
          topic: parsed.topic ?? null,
          language: parsed.language,
          difficulty: parsed.difficulty,
          school_name: parsed.school_name ?? null,
          duration_minutes: parsed.duration_minutes ?? null,
          instructions_en: parsed.instructions_en ?? null,
          instructions_hi: parsed.instructions_hi ?? null,
          total_marks: totalMarks,
          show_curriculum_disclaimer: parsed.show_curriculum_disclaimer,
          status: parsed.status,
        })
        .select('id')
        .single();

      if (createError) throw createError;

      if (parsed.sections.length > 0) {
        await replaceSectionsAndQuestions(teacherId, created.id, parsed.sections);
      }

      const fullDoc = await fetchFullDocument(teacherId, created.id);
      sendJson(res, 201, { document: fullDoc });
      return;
    }

    if (req.method === 'PATCH') {
      if (!idParam) {
        sendJson(res, 400, { error: 'Document id query parameter is required' });
        return;
      }
      const docId = uuidSchema.parse(idParam);
      const parsed = saveDocumentSchema.partial().parse(req.body ?? {});

      const { sections, ...metaUpdates } = parsed;
      let computedTotal: number | undefined;

      if (sections) {
        computedTotal = await replaceSectionsAndQuestions(teacherId, docId, sections);
      }

      const updatePayload: Record<string, unknown> = { ...metaUpdates };
      if (computedTotal !== undefined) {
        updatePayload.total_marks = computedTotal;
      }

      if (Object.keys(updatePayload).length > 0) {
        const { error: updateError } = await supabase
          .from('documents')
          .update(updatePayload)
          .eq('id', docId)
          .eq('teacher_id', teacherId);
        if (updateError) throw updateError;
      }

      const updatedDoc = await fetchFullDocument(teacherId, docId);
      if (!updatedDoc) {
        sendJson(res, 404, { error: 'Document not found' });
        return;
      }

      sendJson(res, 200, { document: updatedDoc });
      return;
    }

    if (req.method === 'DELETE') {
      if (!idParam) {
        sendJson(res, 400, { error: 'Document id query parameter is required' });
        return;
      }
      const docId = uuidSchema.parse(idParam);
      const { error } = await supabase
        .from('documents')
        .delete()
        .eq('id', docId)
        .eq('teacher_id', teacherId);
      if (error) throw error;
      sendJson(res, 200, { deleted: true, id: docId });
      return;
    }

    methodNotAllowed(res, ['GET', 'POST', 'PATCH', 'DELETE']);
  } catch (error) {
    handleApiError(res, error);
  }
}
