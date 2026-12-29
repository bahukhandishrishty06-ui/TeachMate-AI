import type {
  ClassLevel,
  ContentLanguage,
  DocumentQuestion,
  DocumentType,
  MarkingSchemeStep,
  QuestionType,
  TeachingDocument,
} from '@/types/document';

export interface QuestionBankItem {
  id: string;
  class_level: ClassLevel;
  subject: string;
  topic: string | null;
  language: ContentLanguage;
  question_type: QuestionType;
  difficulty: 'easy' | 'medium' | 'hard';
  prompt_en: string;
  prompt_hi: string | null;
  payload: Record<string, unknown>;
  answer_en: string | null;
  answer_hi: string | null;
  marking_scheme: MarkingSchemeStep[];
  default_marks: number;
  tags: string[];
  is_favorite: boolean;
  created_at: string;
  updated_at: string;
}

export interface WorkspaceSettings {
  id: string;
  full_name: string;
  school_name: string | null;
  default_language: ContentLanguage;
  preferred_classes: ClassLevel[];
  updated_at: string;
}

export interface StudyMaterialSummary {
  id: string;
  title: string;
  class_level: ClassLevel | null;
  subject: string | null;
  language: ContentLanguage;
  file_name: string;
  mime_type: string;
  file_size_bytes: number;
  extraction_status: 'pending' | 'ready' | 'failed';
  created_at: string;
  updated_at: string;
}

export interface DocumentSummary {
  id: string;
  parent_document_id: string | null;
  set_label: 'A' | 'B' | 'C' | null;
  title: string;
  doc_type: DocumentType;
  class_level: ClassLevel;
  subject: string;
  topic: string | null;
  language: ContentLanguage;
  difficulty: 'easy' | 'medium' | 'hard' | 'mixed';
  total_marks: number;
  status: 'draft' | 'final';
  created_at: string;
  updated_at: string;
}

export class ApiError extends Error {
  status: number;
  code?: string;

  constructor(message: string, status: number, code?: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
  }
}

async function requestJson<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers ?? {}),
    },
  });

  const text = await response.text();
  let data: Record<string, unknown> = {};
  if (text) {
    try {
      data = JSON.parse(text) as Record<string, unknown>;
    } catch {
      throw new ApiError(
        'Server returned an unexpected response. Make sure the /api server is running (e.g., vercel dev).',
        response.status,
      );
    }
  }

  if (!response.ok) {
    const message =
      typeof data.error === 'string' ? data.error : `Request failed (${response.status})`;
    const code = typeof data.code === 'string' ? data.code : undefined;
    throw new ApiError(message, response.status, code);
  }

  return data as T;
}

export const api = {
  getSettings: () => requestJson<{ settings: WorkspaceSettings }>('/api/settings'),
  updateSettings: (payload: Partial<Omit<WorkspaceSettings, 'id' | 'updated_at'>>) =>
    requestJson<{ settings: WorkspaceSettings }>('/api/settings', {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  listDocuments: (params?: { class_level?: string; doc_type?: string }) => {
    const qs = new URLSearchParams();
    if (params?.class_level) qs.set('class_level', params.class_level);
    if (params?.doc_type) qs.set('doc_type', params.doc_type);
    const query = qs.toString() ? `?${qs.toString()}` : '';
    return requestJson<{ documents: DocumentSummary[] }>(`/api/documents${query}`);
  },
  getDocument: (id: string) =>
    requestJson<{ document: TeachingDocument }>(`/api/documents?id=${encodeURIComponent(id)}`),
  deleteDocument: (id: string) =>
    requestJson<{ deleted: boolean; id: string }>(`/api/documents?id=${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),

  updateDocument: (id: string, document: Partial<TeachingDocument>) =>
    requestJson<{ document: TeachingDocument }>(`/api/documents?id=${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(document),
    }),

  regenerateQuestion: (payload: {
    class_level: ClassLevel;
    subject: string;
    topic: string;
    language: ContentLanguage;
    question_type: string;
    difficulty: 'easy' | 'medium' | 'hard';
    marks: number;
    existing_prompts: string[];
  }) =>
    requestJson<{
      question: Omit<DocumentQuestion, 'id' | 'section_id' | 'document_id' | 'sort_order'>;
      model: string;
    }>('/api/regenerate-question', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  listQuestionBank: (params?: { class_level?: string; subject?: string }) => {
    const qs = new URLSearchParams();
    if (params?.class_level) qs.set('class_level', params.class_level);
    if (params?.subject) qs.set('subject', params.subject);
    const query = qs.toString() ? `?${qs.toString()}` : '';
    return requestJson<{ items: QuestionBankItem[] }>(`/api/question-bank${query}`);
  },
  saveToQuestionBank: (payload: {
    class_level: ClassLevel;
    subject: string;
    topic?: string | null;
    language: ContentLanguage;
    question_type: string;
    difficulty: 'easy' | 'medium' | 'hard';
    prompt_en: string;
    prompt_hi?: string | null;
    payload: Record<string, unknown>;
    answer_en?: string | null;
    answer_hi?: string | null;
    marking_scheme: MarkingSchemeStep[];
    default_marks: number;
  }) =>
    requestJson<{ item: QuestionBankItem }>('/api/question-bank', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  deleteQuestionBankItem: (id: string) =>
    requestJson<{ deleted: boolean; id: string }>(`/api/question-bank?id=${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),

  listMaterials: () => requestJson<{ materials: StudyMaterialSummary[] }>('/api/materials'),
  createMaterial: (payload: {
    title: string;
    class_level?: ClassLevel | null;
    subject?: string | null;
    language?: ContentLanguage;
    file_name?: string;
    mime_type?: 'text/plain' | 'text/markdown' | 'application/pdf';
    file_size_bytes?: number;
    extracted_text?: string | null;
    request_signed_upload?: boolean;
  }) =>
    requestJson<{ material: StudyMaterialSummary; uploadUrl: string | null }>('/api/materials', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  deleteMaterial: (id: string) =>
    requestJson<{ deleted: boolean; id: string }>(`/api/materials?id=${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),

  generateDocument: (payload: {
    doc_type: DocumentType;
    class_level: ClassLevel;
    subject: string;
    topic: string;
    language: ContentLanguage;
    difficulty: 'easy' | 'medium' | 'hard' | 'mixed';
    question_count: number;
    selected_types: string[];
    school_name?: string | null;
    duration_minutes?: number | null;
    extra_instructions?: string | null;
    material_ids?: string[];
    show_curriculum_disclaimer?: boolean;
    save_to_library?: boolean;
  }) =>
    requestJson<{ document: TeachingDocument; saved: boolean; model: string }>('/api/generate', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  generateSetVariant: (payload: {
    parent_document_id?: string | null;
    set_label: 'B' | 'C';
    title: string;
    doc_type: DocumentType;
    class_level: ClassLevel;
    subject: string;
    topic?: string | null;
    language: ContentLanguage;
    difficulty: 'easy' | 'medium' | 'hard' | 'mixed';
    school_name?: string | null;
    duration_minutes?: number | null;
    show_curriculum_disclaimer?: boolean;
    sections: Array<{
      title_en: string;
      title_hi?: string | null;
      questions: Array<{
        question_type: string;
        marks: number;
        difficulty: 'easy' | 'medium' | 'hard';
        prompt_en: string;
      }>;
    }>;
  }) =>
    requestJson<{ document: TeachingDocument; saved: boolean; model: string }>('/api/generate-sets', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
};
