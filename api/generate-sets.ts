import crypto from 'node:crypto';
import type { VercelRequest, VercelResponse } from '@vercel/node';
import { z } from 'zod';
import { isSupabaseConfigured } from './_lib/env.js';
import { generateStructuredJson, isGeminiConfigured } from './_lib/gemini.js';
import { handleApiError, methodNotAllowed, sendJson } from './_lib/http.js';
import { recalculateDocumentMarks } from './_lib/marks.js';
import { buildSystemInstruction } from './_lib/prompts.js';
import {
  classLevelSchema,
  contentLanguageSchema,
  difficultySchema,
  documentTypeSchema,
  generatedPaperSchema,
} from './_lib/schemas.js';
import { getSupabaseAdmin } from './_lib/supabaseAdmin.js';
import { resolveTeacherId } from './_lib/workspace.js';

const generateSetSchema = z.object({
  parent_document_id: z.string().uuid().nullable().optional(),
  set_label: z.enum(['B', 'C']),
  title: z.string().min(1).max(200),
  doc_type: documentTypeSchema,
  class_level: classLevelSchema,
  subject: z.string().min(1).max(100),
  topic: z.string().max(200).nullable().optional(),
  language: contentLanguageSchema.default('en'),
  difficulty: difficultySchema.default('mixed'),
  school_name: z.string().max(200).nullable().optional(),
  duration_minutes: z.number().int().positive().max(300).nullable().optional(),
  show_curriculum_disclaimer: z.boolean().default(true),
  sections: z
    .array(
      z.object({
        title_en: z.string().min(1),
        title_hi: z.string().nullable().optional(),
        questions: z
          .array(
            z.object({
              question_type: z.string().min(1),
              marks: z.number().min(0).max(100),
              difficulty: z.enum(['easy', 'medium', 'hard']),
              prompt_en: z.string().min(1),
            }),
          )
          .min(1),
      }),
    )
    .min(1),
});

export default async function handler(req: VercelRequest, res: VercelResponse): Promise<void> {
  if (req.method !== 'POST') {
    methodNotAllowed(res, ['POST']);
    return;
  }

  try {
    if (!isGeminiConfigured()) {
      sendJson(res, 503, {
        error: 'GEMINI_API_KEY is not configured yet.',
        code: 'GEMINI_NOT_CONFIGURED',
      });
      return;
    }

    const input = generateSetSchema.parse(req.body ?? {});
    const blueprint = input.sections
      .map(
        (sec, sIdx) =>
          `Section ${sIdx + 1}: "${sec.title_en}" (${sec.questions.length} questions)\n` +
          sec.questions
            .map(
              (q, qIdx) =>
                `  - Q${qIdx + 1}: type=${q.question_type}, marks=${q.marks}, difficulty=${q.difficulty} (DO NOT repeat: "${q.prompt_en}")`,
            )
            .join('\n'),
      )
      .join('\n');

    const userPrompt = `Create parallel **Set ${input.set_label}** for this ${input.class_level} ${input.subject} ${input.doc_type.replace('_', ' ')}.
Topic: ${input.topic || input.title}
Language: ${input.language}

Match the EXACT section count, question types, difficulties, and marks below, but write COMPLETELY FRESH, NON-DUPLICATE questions so students sitting nearby cannot copy:

${blueprint}

Return ONLY a single valid JSON object:
{
  "title": "${input.title}",
  "instructions_en": "string | null",
  "instructions_hi": "string | null",
  "sections": [
    {
      "title_en": "string",
      "title_hi": "string | null",
      "instructions_en": "string | null",
      "instructions_hi": "string | null",
      "questions": [
        {
          "question_type": "string",
          "prompt_en": "string",
          "prompt_hi": "string | null",
          "payload": {},
          "answer_en": "string",
          "answer_hi": "string | null",
          "marking_scheme": [{ "point": "string", "marks": 1 }],
          "marks": 1,
          "difficulty": "easy | medium | hard"
        }
      ]
    }
  ]
}`;

    const aiResult = await generateStructuredJson({
      systemInstruction: buildSystemInstruction(input.language),
      userPrompt,
      parse: (raw) => generatedPaperSchema.parse(raw),
    });

    const nowIso = new Date().toISOString();
    const docId = crypto.randomUUID();
    const normalizedSections = aiResult.data.sections.map((sec, sIdx) => {
      const secId = crypto.randomUUID();
      return {
        id: secId,
        document_id: docId,
        sort_order: sIdx,
        title_en: sec.title_en,
        title_hi: sec.title_hi ?? null,
        instructions_en: sec.instructions_en ?? null,
        instructions_hi: sec.instructions_hi ?? null,
        section_marks: 0,
        questions: sec.questions.map((q, qIdx) => ({
          id: crypto.randomUUID(),
          section_id: secId,
          document_id: docId,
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

    let resultDoc = {
      id: docId,
      parent_document_id: input.parent_document_id ?? null,
      set_label: input.set_label,
      title: aiResult.data.title || input.title,
      doc_type: input.doc_type,
      class_level: input.class_level,
      subject: input.subject,
      topic: input.topic ?? null,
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
    if (isSupabaseConfigured()) {
      const teacherId = await resolveTeacherId();
      const supabase = getSupabaseAdmin();

      await supabase.from('generation_logs').insert({
        teacher_id: teacherId,
        action: 'generate_sets',
        model: aiResult.model,
        status: 'success',
        input_tokens: aiResult.inputTokens ?? null,
        output_tokens: aiResult.outputTokens ?? null,
      });

      const { data: insertedDoc, error: docError } = await supabase
        .from('documents')
        .insert({
          teacher_id: teacherId,
          parent_document_id: input.parent_document_id ?? null,
          set_label: input.set_label,
          title: resultDoc.title,
          doc_type: resultDoc.doc_type,
          class_level: resultDoc.class_level,
          subject: resultDoc.subject,
          topic: resultDoc.topic,
          language: resultDoc.language,
          difficulty: resultDoc.difficulty,
          school_name: resultDoc.school_name,
          duration_minutes: resultDoc.duration_minutes,
          instructions_en: resultDoc.instructions_en,
          instructions_hi: resultDoc.instructions_hi,
          total_marks: totalMarks,
          show_curriculum_disclaimer: resultDoc.show_curriculum_disclaimer,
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

        const { data: insertedQs, error: qError } = await supabase
          .from('document_questions')
          .insert(
            sec.questions.map((q) => ({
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
            })),
          )
          .select('*');

        if (qError) throw qError;
        persistedSections.push({ ...insertedSec, questions: insertedQs ?? [] });
      }

      resultDoc = { ...insertedDoc, sections: persistedSections };
      saved = true;
    }

    sendJson(res, 200, { document: resultDoc, saved, model: aiResult.model });
  } catch (error) {
    handleApiError(res, error);
  }
}
