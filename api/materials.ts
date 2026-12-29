import crypto from 'node:crypto';
import type { VercelRequest, VercelResponse } from '@vercel/node';
import { z } from 'zod';
import { handleApiError, methodNotAllowed, sendJson } from './_lib/http.js';
import { classLevelSchema, contentLanguageSchema } from './_lib/schemas.js';
import { getSupabaseAdmin } from './_lib/supabaseAdmin.js';
import { resolveTeacherId } from './_lib/workspace.js';

const uuidSchema = z.string().uuid();

const createMaterialSchema = z.object({
  title: z.string().min(1).max(200),
  class_level: classLevelSchema.nullable().optional(),
  subject: z.string().max(100).nullable().optional(),
  language: contentLanguageSchema.default('en'),
  file_name: z.string().min(1).max(255).default('notes.txt'),
  mime_type: z.enum(['text/plain', 'text/markdown', 'application/pdf']).default('text/plain'),
  file_size_bytes: z.number().int().min(0).max(10 * 1024 * 1024).default(0),
  extracted_text: z.string().max(60000).nullable().optional(),
  request_signed_upload: z.boolean().default(false),
});

export default async function handler(req: VercelRequest, res: VercelResponse): Promise<void> {
  try {
    const teacherId = await resolveTeacherId();
    const supabase = getSupabaseAdmin();
    const idParam = typeof req.query.id === 'string' ? req.query.id : undefined;

    if (req.method === 'GET') {
      const { data, error } = await supabase
        .from('study_materials')
        .select(
          'id, title, class_level, subject, language, file_name, mime_type, file_size_bytes, extraction_status, created_at, updated_at',
        )
        .eq('teacher_id', teacherId)
        .order('created_at', { ascending: false })
        .limit(100);

      if (error) throw error;
      sendJson(res, 200, { materials: data ?? [] });
      return;
    }

    if (req.method === 'POST') {
      const parsed = createMaterialSchema.parse(req.body ?? {});
      const safeFileName = parsed.file_name.replace(/[^a-zA-Z0-9._-]+/g, '_');
      const filePath = `${teacherId}/${crypto.randomUUID()}-${safeFileName}`;
      const hasText = Boolean(parsed.extracted_text && parsed.extracted_text.trim().length > 0);

      let uploadUrl: string | null = null;
      if (parsed.request_signed_upload) {
        const { data: signed, error: signError } = await supabase.storage
          .from('study-materials')
          .createSignedUploadUrl(filePath);
        if (signError) throw signError;
        uploadUrl = signed.signedUrl;
      }

      const { data, error } = await supabase
        .from('study_materials')
        .insert({
          teacher_id: teacherId,
          title: parsed.title,
          class_level: parsed.class_level ?? null,
          subject: parsed.subject ?? null,
          language: parsed.language,
          file_path: filePath,
          file_name: safeFileName,
          mime_type: parsed.mime_type,
          file_size_bytes: parsed.file_size_bytes,
          extracted_text: hasText ? parsed.extracted_text!.trim() : null,
          extraction_status: hasText ? 'ready' : 'pending',
        })
        .select(
          'id, title, class_level, subject, language, file_name, mime_type, file_size_bytes, extraction_status, created_at, updated_at',
        )
        .single();

      if (error) throw error;
      sendJson(res, 201, { material: data, uploadUrl });
      return;
    }

    if (req.method === 'DELETE') {
      if (!idParam) {
        sendJson(res, 400, { error: 'Material id is required' });
        return;
      }
      const materialId = uuidSchema.parse(idParam);
      const { data: existing, error: fetchError } = await supabase
        .from('study_materials')
        .select('file_path')
        .eq('id', materialId)
        .eq('teacher_id', teacherId)
        .maybeSingle();

      if (fetchError) throw fetchError;
      if (existing?.file_path) {
        await supabase.storage.from('study-materials').remove([existing.file_path]);
      }

      const { error } = await supabase
        .from('study_materials')
        .delete()
        .eq('id', materialId)
        .eq('teacher_id', teacherId);

      if (error) throw error;
      sendJson(res, 200, { deleted: true, id: materialId });
      return;
    }

    methodNotAllowed(res, ['GET', 'POST', 'DELETE']);
  } catch (error) {
    handleApiError(res, error);
  }
}
