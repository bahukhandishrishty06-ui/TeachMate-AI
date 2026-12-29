import crypto from 'node:crypto';
import type { VercelRequest, VercelResponse } from '@vercel/node';
import { isSupabaseConfigured } from './_lib/env.js';
import { generateStructuredJson, isGeminiConfigured } from './_lib/gemini.js';
import { handleApiError, methodNotAllowed, sendJson } from './_lib/http.js';
import { recalculateDocumentMarks } from './_lib/marks.js';
import { buildGenerateUserPrompt, buildSystemInstruction } from './_lib/prompts.js';
import { generatedPaperSchema, generateRequestSchema } from './_lib/schemas.js';
import { getSupabaseAdmin } from './_lib/supabaseAdmin.js';
import { resolveTeacherId } from './_lib/workspace.js';

export default async function handler(req: VercelRequest, res: VercelResponse): Promise<void> {
  if (req.method !== 'POST') {
    methodNotAllowed(res, ['POST']);
    return;
  }

  try {
    if (!isGeminiConfigured()) {
      sendJson(res, 503, {
        error:
          'GEMINI_API_KEY is not configured yet. Add it to your Vercel environment variables or local .env file to generate papers.',
        code: 'GEMINI_NOT_CONFIGURED',
      });
      return;
    }

    const input = generateRequestSchema.parse(req.body ?? {});

    // Optional reference materials lookup when Supabase is configured
    let referenceText = '';
    const canUseDb = isSupabaseConfigured();
    const teacherId = canUseDb ? await resolveTeacherId() : null;

    if (canUseDb && teacherId && input.material_ids.length > 0) {
      const supabase = getSupabaseAdmin();
      const { data: materials } = await supabase
        .from('study_materials')
        .select('title, extracted_text')
        .eq('teacher_id', teacherId)
        .in('id', input.material_ids)
        .eq('extraction_status', 'ready');

      referenceText = (materials ?? [])
        .filter((m) => Boolean(m.extracted_text))
        .map((m) => `### ${m.title}\n${m.extracted_text}`)
        .join('\n\n');
    }

    const systemInstruction = buildSystemInstruction(input.language);
    const userPrompt = buildGenerateUserPrompt({
      ...input,
      reference_text: referenceText || null,
    });

    const aiResult = await generateStructuredJson({
      systemInstruction,
      userPrompt,
      parse: (raw) => generatedPaperSchema.parse(raw),
    });

    // Build normalized document with deterministic marks (never trust LLM totals)
    const nowIso = new Date().toISOString();
    const tempDocId = crypto.randomUUID();
    const normalizedSections = aiResult.data.sections.map((sec, sIdx) => {
      const secId = crypto.randomUUID();
      return {
        id: secId,
        document_id: tempDocId,
        sort_order: sIdx,
        title_en: sec.title_en,
        title_hi: sec.title_hi ?? null,
        instructions_en: sec.instructions_en ?? null,
        instructions_hi: sec.instructions_hi ?? null,
        section_marks: 0,
        questions: sec.questions.map((q, qIdx) => ({
          id: crypto.randomUUID(),
          section_id: secId,
          document_id: tempDocId,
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
        })),
      };
    });

    const { sections: computedSections, totalMarks } = recalculateDocumentMarks(normalizedSections);

    let savedDocument = {
      id: tempDocId,
      parent_document_id: null,
      set_label: 'A' as const,
      title: aiResult.data.title,
      doc_type: input.doc_type,
      class_level: input.class_level,
      subject: input.subject,
      topic: input.topic,
      language: input.language,
      difficulty: input.difficulty,
      school_name: input.school_name ?? null,
      duration_minutes: input.duration_minutes ?? null,
      instructions_en: aiResult.data.instructions_en ?? null,
      instructions_hi: aiResult.data.instructions_hi ?? null,
      total_marks: totalMarks,
      show_curriculum_disclaimer: input.show_curriculum_disclaimer,
      status: 'draft' as const,
      sections: computedSections,
      created_at: nowIso,
      updated_at: nowIso,
    };

    let saved = false;

    if (canUseDb && teacherId && input.save_to_library) {
      const supabase = getSupabaseAdmin();

      // Audit generation log (non-blocking if it fails)
      await supabase.from('generation_logs').insert({
        teacher_id: teacherId,
        action: 'generate',
        model: aiResult.model,
        status: 'success',
        input_tokens: aiResult.inputTokens ?? null,
        output_tokens: aiResult.outputTokens ?? null,
      });

      const { data: insertedDoc, error: docError } = await supabase
        .from('documents')
        .insert({
          teacher_id: teacherId,
          set_label: 'A',
          title: savedDocument.title,
          doc_type: savedDocument.doc_type,
          class_level: savedDocument.class_level,
          subject: savedDocument.subject,
          topic: savedDocument.topic,
          language: savedDocument.language,
          difficulty: savedDocument.difficulty,
          school_name: savedDocument.school_name,
          duration_minutes: savedDocument.duration_minutes,
          instructions_en: savedDocument.instructions_en,
          instructions_hi: savedDocument.instructions_hi,
          total_marks: totalMarks,
          show_curriculum_disclaimer: savedDocument.show_curriculum_disclaimer,
          status: 'draft',
        })
        .select('*')
        .single();

      if (docError) throw docError;

      const persistedSections = [];
      for (const sec of computedSections) {
        const { data: insertedSec, error: secError } = await supabase
          .from('document_sections')
          .insert({
            document_id: insertedDoc.id,
            teacher_id: teacherId,
            sort_order: sec.sort_order,
            title_en: sec.title_en,
            title_hi: sec.title_hi,
            instructions_en: sec.instructions_en,
            instructions_hi: sec.instructions_hi,
            section_marks: sec.section_marks,
          })
          .select('*')
          .single();

        if (secError) throw secError;

        const qRows = sec.questions.map((q) => ({
          section_id: insertedSec.id,
          document_id: insertedDoc.id,
          teacher_id: teacherId,
          sort_order: q.sort_order,
          question_type: q.question_type,
          prompt_en: q.prompt_en,
          prompt_hi: q.prompt_hi,
          payload: q.payload,
          answer_en: q.answer_en,
          answer_hi: q.answer_hi,
          marking_scheme: q.marking_scheme,
          marks: q.marks,
          difficulty: q.difficulty,
        }));

        const { data: insertedQuestions, error: qError } = await supabase
          .from('document_questions')
          .insert(qRows)
          .select('*');

        if (qError) throw qError;

        persistedSections.push({
          ...insertedSec,
          questions: insertedQuestions ?? [],
        });
      }

      if (input.material_ids.length > 0) {
        await supabase.from('document_materials').insert(
          input.material_ids.map((material_id) => ({
            document_id: insertedDoc.id,
            material_id,
          })),
        );
      }

      savedDocument = { ...insertedDoc, sections: persistedSections };
      saved = true;
    }

    sendJson(res, 200, { document: savedDocument, saved, model: aiResult.model });
  } catch (error) {
    handleApiError(res, error);
  }
}
