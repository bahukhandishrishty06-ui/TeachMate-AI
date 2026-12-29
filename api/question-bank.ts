import type { VercelRequest, VercelResponse } from '@vercel/node';
import { z } from 'zod';
import { handleApiError, methodNotAllowed, sendJson } from './_lib/http.js';
import { createQuestionBankSchema } from './_lib/schemas.js';
import { getSupabaseAdmin } from './_lib/supabaseAdmin.js';
import { resolveTeacherId } from './_lib/workspace.js';

const uuidSchema = z.string().uuid();

export default async function handler(req: VercelRequest, res: VercelResponse): Promise<void> {
  try {
    const teacherId = await resolveTeacherId();
    const supabase = getSupabaseAdmin();
    const idParam = typeof req.query.id === 'string' ? req.query.id : undefined;

    if (req.method === 'GET') {
      let query = supabase
        .from('question_bank')
        .select('*')
        .eq('teacher_id', teacherId)
        .order('updated_at', { ascending: false })
        .limit(200);

      if (typeof req.query.class_level === 'string' && req.query.class_level) {
        query = query.eq('class_level', req.query.class_level);
      }
      if (typeof req.query.subject === 'string' && req.query.subject) {
        query = query.eq('subject', req.query.subject);
      }
      if (typeof req.query.question_type === 'string' && req.query.question_type) {
        query = query.eq('question_type', req.query.question_type);
      }

      const { data, error } = await query;
      if (error) throw error;
      sendJson(res, 200, { items: data ?? [] });
      return;
    }

    if (req.method === 'POST') {
      const parsed = createQuestionBankSchema.parse(req.body ?? {});
      const { data, error } = await supabase
        .from('question_bank')
        .insert({ ...parsed, teacher_id: teacherId })
        .select('*')
        .single();
      if (error) throw error;
      sendJson(res, 201, { item: data });
      return;
    }

    if (req.method === 'PATCH') {
      if (!idParam) {
        sendJson(res, 400, { error: 'Question bank id is required' });
        return;
      }
      const itemId = uuidSchema.parse(idParam);
      const parsed = createQuestionBankSchema.partial().parse(req.body ?? {});
      const { data, error } = await supabase
        .from('question_bank')
        .update(parsed)
        .eq('id', itemId)
        .eq('teacher_id', teacherId)
        .select('*')
        .single();
      if (error) throw error;
      sendJson(res, 200, { item: data });
      return;
    }

    if (req.method === 'DELETE') {
      if (!idParam) {
        sendJson(res, 400, { error: 'Question bank id is required' });
        return;
      }
      const itemId = uuidSchema.parse(idParam);
      const { error } = await supabase
        .from('question_bank')
        .delete()
        .eq('id', itemId)
        .eq('teacher_id', teacherId);
      if (error) throw error;
      sendJson(res, 200, { deleted: true, id: itemId });
      return;
    }

    methodNotAllowed(res, ['GET', 'POST', 'PATCH', 'DELETE']);
  } catch (error) {
    handleApiError(res, error);
  }
}
