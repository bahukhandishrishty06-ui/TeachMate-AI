import { getServerEnv } from './env.js';

/**
 * Resolves the active teacher workspace ID.
 *
 * Currently returns DEFAULT_TEACHER_ID so TeachMate AI works with zero sign-in.
 * When multi-teacher Supabase Auth is turned on later, replace this function
 * to verify `Authorization: Bearer <jwt>` via supabase.auth.getUser(token).
 */
export async function resolveTeacherId(): Promise<string> {
  return getServerEnv().DEFAULT_TEACHER_ID;
}
