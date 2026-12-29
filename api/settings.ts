import type { VercelRequest, VercelResponse } from '@vercel/node';
import { handleApiError, methodNotAllowed, sendJson } from './_lib/http.js';
import { updateSettingsSchema } from './_lib/schemas.js';
import { getSupabaseAdmin } from './_lib/supabaseAdmin.js';
import { resolveTeacherId } from './_lib/workspace.js';

export default async function handler(req: VercelRequest, res: VercelResponse): Promise<void> {
  try {
    const teacherId = await resolveTeacherId();
    const supabase = getSupabaseAdmin();

    if (req.method === 'GET') {
      const { data, error } = await supabase
        .from('profiles')
        .select('id, full_name, school_name, default_language, preferred_classes, updated_at')
        .eq('id', teacherId)
        .maybeSingle();

      if (error) throw error;
      if (!data) {
        const { data: created, error: insertError } = await supabase
          .from('profiles')
          .insert({ id: teacherId, full_name: 'Teacher', default_language: 'en' })
          .select('id, full_name, school_name, default_language, preferred_classes, updated_at')
          .single();
        if (insertError) throw insertError;
        sendJson(res, 200, { settings: created });
        return;
      }

      sendJson(res, 200, { settings: data });
      return;
    }

    if (req.method === 'PATCH') {
      const parsed = updateSettingsSchema.parse(req.body ?? {});
      const { data, error } = await supabase
        .from('profiles')
        .update(parsed)
        .eq('id', teacherId)
        .select('id, full_name, school_name, default_language, preferred_classes, updated_at')
        .single();

      if (error) throw error;
      sendJson(res, 200, { settings: data });
      return;
    }

    methodNotAllowed(res, ['GET', 'PATCH']);
  } catch (error) {
    handleApiError(res, error);
  }
}
