import type { VercelResponse } from '@vercel/node';
import { ZodError } from 'zod';
import { isSupabaseConfigured } from './env.js';

export function sendJson(res: VercelResponse, status: number, body: unknown): void {
  res.status(status).setHeader('Content-Type', 'application/json');
  res.send(JSON.stringify(body));
}

export function handleApiError(res: VercelResponse, error: unknown): void {
  if (error instanceof ZodError) {
    sendJson(res, 400, {
      error: 'Validation failed',
      details: error.issues.map((i) => ({ path: i.path.join('.'), message: i.message })),
    });
    return;
  }

  if (!isSupabaseConfigured()) {
    sendJson(res, 503, {
      error:
        'Database is not configured yet. Please add SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY to your environment.',
      code: 'SUPABASE_NOT_CONFIGURED',
    });
    return;
  }

  const message = error instanceof Error ? error.message : 'Unexpected server error';
  console.error('[API error]', message);
  sendJson(res, 500, { error: message });
}

export function methodNotAllowed(res: VercelResponse, allowed: string[]): void {
  res.setHeader('Allow', allowed.join(', '));
  sendJson(res, 405, { error: `Method not allowed. Use: ${allowed.join(', ')}` });
}
