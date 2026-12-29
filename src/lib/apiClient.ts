import type { ClassLevel, ContentLanguage, DocumentType, TeachingDocument } from '@/types/document';

export interface WorkspaceSettings {
  id: string;
  full_name: string;
  school_name: string | null;
  default_language: ContentLanguage;
  preferred_classes: ClassLevel[];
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
    show_curriculum_disclaimer?: boolean;
    save_to_library?: boolean;
  }) =>
    requestJson<{ document: TeachingDocument; saved: boolean; model: string }>('/api/generate', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
};
