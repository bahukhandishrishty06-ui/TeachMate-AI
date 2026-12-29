import type {
  ClassLevel,
  ContentLanguage,
  DocumentType,
  EarlyLearningQuestionType,
  PrimaryQuestionType,
} from '@/types/document';

export const CLASS_LEVELS: readonly ClassLevel[] = [
  'Nursery',
  'LKG',
  'UKG',
  'Class 1',
  'Class 2',
  'Class 3',
  'Class 4',
  'Class 5',
] as const;

export const EARLY_LEARNING_CLASSES: readonly ClassLevel[] = ['Nursery', 'LKG', 'UKG'] as const;

export function isEarlyLearningClass(level: ClassLevel): boolean {
  return (EARLY_LEARNING_CLASSES as readonly string[]).includes(level);
}

export const DOCUMENT_TYPE_LABELS: Record<DocumentType, string> = {
  worksheet: 'Worksheet',
  exam_paper: 'Exam Paper',
  quiz: 'Quiz',
};

export const LANGUAGE_LABELS: Record<ContentLanguage, string> = {
  en: 'English',
  hi: 'Hindi (हिन्दी)',
  bilingual: 'Bilingual (English + हिन्दी)',
};

export const EARLY_LEARNING_ACTIVITIES: ReadonlyArray<{
  type: EarlyLearningQuestionType;
  label: string;
}> = [
  { type: 'tracing', label: 'Alphabet & Number Tracing' },
  { type: 'picture_recognition', label: 'Picture Recognition' },
  { type: 'matching', label: 'Matching Activities' },
  { type: 'counting', label: 'Counting Objects' },
  { type: 'colours_shapes', label: 'Colours & Shapes' },
  { type: 'missing_letters', label: 'Missing Letters' },
  { type: 'phonics', label: 'Phonics' },
  { type: 'vocabulary', label: 'Vocabulary' },
  { type: 'join_the_dots', label: 'Join the Dots' },
  { type: 'drawing_colouring', label: 'Drawing & Colouring' },
];

export const PRIMARY_QUESTION_TYPES: ReadonlyArray<{
  type: PrimaryQuestionType;
  label: string;
}> = [
  { type: 'mcq', label: 'Multiple Choice (MCQ)' },
  { type: 'fill_in_blanks', label: 'Fill in the Blanks' },
  { type: 'true_false', label: 'True or False' },
  { type: 'match_following', label: 'Match the Following' },
  { type: 'short_answer', label: 'Short Answer' },
  { type: 'long_answer', label: 'Long Answer' },
  { type: 'reading_comprehension', label: 'Reading Comprehension' },
  { type: 'math_problem', label: 'Mathematics Problems' },
  { type: 'application', label: 'Application-Based' },
];

export const SUBJECT_SUGGESTIONS: Record<'early' | 'primary', readonly string[]> = {
  early: ['English', 'Hindi (हिन्दी)', 'Mathematics', 'Colours & Shapes', 'General Awareness', 'Rhymes & Phonics'],
  primary: ['English', 'Hindi (हिन्दी)', 'Mathematics', 'EVS / Science', 'Social Studies', 'General Knowledge'],
};
