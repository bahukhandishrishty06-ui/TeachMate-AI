export type ClassLevel =
  | 'Nursery'
  | 'LKG'
  | 'UKG'
  | 'Class 1'
  | 'Class 2'
  | 'Class 3'
  | 'Class 4'
  | 'Class 5';

export type DocumentType = 'worksheet' | 'exam_paper' | 'quiz';

export type ContentLanguage = 'en' | 'hi' | 'bilingual';

export type Difficulty = 'easy' | 'medium' | 'hard' | 'mixed';

export type EarlyLearningQuestionType =
  | 'tracing'
  | 'picture_recognition'
  | 'matching'
  | 'counting'
  | 'colours_shapes'
  | 'missing_letters'
  | 'phonics'
  | 'vocabulary'
  | 'join_the_dots'
  | 'drawing_colouring';

export type PrimaryQuestionType =
  | 'mcq'
  | 'fill_in_blanks'
  | 'true_false'
  | 'match_following'
  | 'short_answer'
  | 'long_answer'
  | 'reading_comprehension'
  | 'math_problem'
  | 'application';

export type QuestionType = EarlyLearningQuestionType | PrimaryQuestionType;

export interface MarkingSchemeStep {
  point: string;
  marks: number;
}

export interface DocumentQuestion {
  id: string;
  section_id: string;
  document_id: string;
  sort_order: number;
  question_type: QuestionType;
  prompt_en: string;
  prompt_hi?: string | null;
  payload: Record<string, unknown>;
  answer_en?: string | null;
  answer_hi?: string | null;
  marking_scheme: MarkingSchemeStep[];
  marks: number;
  difficulty: 'easy' | 'medium' | 'hard';
}

export interface DocumentSection {
  id: string;
  document_id: string;
  sort_order: number;
  title_en: string;
  title_hi?: string | null;
  instructions_en?: string | null;
  instructions_hi?: string | null;
  section_marks: number;
  questions: DocumentQuestion[];
}

export interface TeachingDocument {
  id: string;
  parent_document_id?: string | null;
  set_label?: 'A' | 'B' | 'C' | null;
  title: string;
  doc_type: DocumentType;
  class_level: ClassLevel;
  subject: string;
  topic?: string | null;
  language: ContentLanguage;
  difficulty: Difficulty;
  school_name?: string | null;
  duration_minutes?: number | null;
  instructions_en?: string | null;
  instructions_hi?: string | null;
  total_marks: number;
  show_curriculum_disclaimer: boolean;
  status: 'draft' | 'final';
  sections: DocumentSection[];
  created_at: string;
  updated_at: string;
}
