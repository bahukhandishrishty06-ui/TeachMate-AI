import { z } from 'zod';

export const classLevelSchema = z.enum([
  'Nursery',
  'LKG',
  'UKG',
  'Class 1',
  'Class 2',
  'Class 3',
  'Class 4',
  'Class 5',
]);

export const documentTypeSchema = z.enum(['worksheet', 'exam_paper', 'quiz']);
export const contentLanguageSchema = z.enum(['en', 'hi', 'bilingual']);
export const difficultySchema = z.enum(['easy', 'medium', 'hard', 'mixed']);
export const questionDifficultySchema = z.enum(['easy', 'medium', 'hard']);

export const markingSchemeStepSchema = z.object({
  point: z.string().min(1),
  marks: z.number().min(0).max(100),
});

export const questionInputSchema = z.object({
  id: z.string().uuid().optional(),
  source_bank_id: z.string().uuid().nullable().optional(),
  sort_order: z.number().int().min(0).default(0),
  question_type: z.string().min(1).max(60),
  prompt_en: z.string().min(1),
  prompt_hi: z.string().nullable().optional(),
  payload: z.record(z.unknown()).default({}),
  answer_en: z.string().nullable().optional(),
  answer_hi: z.string().nullable().optional(),
  marking_scheme: z.array(markingSchemeStepSchema).default([]),
  marks: z.number().min(0).max(100).default(1),
  difficulty: questionDifficultySchema.default('medium'),
});

export const sectionInputSchema = z.object({
  id: z.string().uuid().optional(),
  sort_order: z.number().int().min(0).default(0),
  title_en: z.string().min(1),
  title_hi: z.string().nullable().optional(),
  instructions_en: z.string().nullable().optional(),
  instructions_hi: z.string().nullable().optional(),
  section_marks: z.number().min(0).default(0),
  questions: z.array(questionInputSchema).default([]),
});

export const saveDocumentSchema = z.object({
  title: z.string().min(1).max(200),
  doc_type: documentTypeSchema,
  class_level: classLevelSchema,
  subject: z.string().min(1).max(100),
  topic: z.string().max(200).nullable().optional(),
  language: contentLanguageSchema.default('en'),
  difficulty: difficultySchema.default('mixed'),
  school_name: z.string().max(200).nullable().optional(),
  duration_minutes: z.number().int().positive().max(300).nullable().optional(),
  instructions_en: z.string().max(2000).nullable().optional(),
  instructions_hi: z.string().max(2000).nullable().optional(),
  parent_document_id: z.string().uuid().nullable().optional(),
  set_label: z.enum(['A', 'B', 'C']).nullable().optional(),
  show_curriculum_disclaimer: z.boolean().default(true),
  status: z.enum(['draft', 'final']).default('draft'),
  sections: z.array(sectionInputSchema).default([]),
});

export const updateSettingsSchema = z.object({
  full_name: z.string().min(1).max(120).optional(),
  school_name: z.string().max(200).nullable().optional(),
  default_language: contentLanguageSchema.optional(),
  preferred_classes: z.array(classLevelSchema).min(1).optional(),
});

export const createQuestionBankSchema = z.object({
  class_level: classLevelSchema,
  subject: z.string().min(1).max(100),
  topic: z.string().max(200).nullable().optional(),
  language: contentLanguageSchema.default('en'),
  question_type: z.string().min(1).max(60),
  difficulty: questionDifficultySchema.default('medium'),
  prompt_en: z.string().min(1),
  prompt_hi: z.string().nullable().optional(),
  payload: z.record(z.unknown()).default({}),
  answer_en: z.string().nullable().optional(),
  answer_hi: z.string().nullable().optional(),
  marking_scheme: z.array(markingSchemeStepSchema).default([]),
  default_marks: z.number().min(0).max(100).default(1),
  tags: z.array(z.string().max(40)).max(20).default([]),
  is_favorite: z.boolean().default(false),
});

export const generateRequestSchema = z.object({
  doc_type: documentTypeSchema,
  class_level: classLevelSchema,
  subject: z.string().min(1).max(100),
  topic: z.string().min(1).max(200),
  language: contentLanguageSchema.default('en'),
  difficulty: difficultySchema.default('mixed'),
  question_count: z.number().int().min(1).max(40).default(10),
  selected_types: z.array(z.string().min(1).max(60)).max(12).default([]),
  school_name: z.string().max(200).nullable().optional(),
  duration_minutes: z.number().int().positive().max(300).nullable().optional(),
  extra_instructions: z.string().max(1000).nullable().optional(),
  material_ids: z.array(z.string().uuid()).max(5).default([]),
  show_curriculum_disclaimer: z.boolean().default(true),
  save_to_library: z.boolean().default(true),
});

export const generatedQuestionSchema = z.object({
  question_type: z.string().min(1),
  prompt_en: z.string().min(1),
  prompt_hi: z.string().nullable().optional(),
  payload: z.record(z.unknown()).default({}),
  answer_en: z.string().nullable().optional(),
  answer_hi: z.string().nullable().optional(),
  marking_scheme: z.array(markingSchemeStepSchema).default([]),
  marks: z.number().min(0).max(100).default(1),
  difficulty: questionDifficultySchema.default('medium'),
});

export const generatedPaperSchema = z.object({
  title: z.string().min(1),
  instructions_en: z.string().nullable().optional(),
  instructions_hi: z.string().nullable().optional(),
  sections: z
    .array(
      z.object({
        title_en: z.string().min(1),
        title_hi: z.string().nullable().optional(),
        instructions_en: z.string().nullable().optional(),
        instructions_hi: z.string().nullable().optional(),
        questions: z.array(generatedQuestionSchema).min(1),
      }),
    )
    .min(1),
});

export const regenerateQuestionRequestSchema = z.object({
  class_level: classLevelSchema,
  subject: z.string().min(1).max(100),
  topic: z.string().min(1).max(200),
  language: contentLanguageSchema.default('en'),
  question_type: z.string().min(1).max(60),
  difficulty: questionDifficultySchema.default('medium'),
  marks: z.number().min(0).max(100).default(1),
  existing_prompts: z.array(z.string()).max(60).default([]),
});
