import type { DocumentSection } from '@/types/document';

/**
 * Simple deterministic string hash so shuffled Word Bank order stays
 * identical between screen preview, Print PDF, and Word (.docx) export.
 */
function hashString(input: string): number {
  let hash = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function deterministicShuffle<T>(items: T[], seed: string): T[] {
  const result = [...items];
  let state = hashString(seed) || 1;
  for (let i = result.length - 1; i > 0; i -= 1) {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    const j = state % (i + 1);
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

export function getSectionFillInBlankWordBank(
  section: Pick<DocumentSection, 'id' | 'questions'>,
  language: 'en' | 'hi' | 'bilingual',
): string[] {
  const blanks = section.questions.filter((q) => q.question_type === 'fill_in_blanks');
  if (blanks.length < 2) return [];

  const rawWords = blanks
    .map((q) => {
      if (language === 'hi') {
        return (q.answer_hi || q.answer_en || '').trim();
      }
      if (language === 'bilingual' && q.answer_en && q.answer_hi && q.answer_hi !== q.answer_en) {
        return `${q.answer_en.trim()} (${q.answer_hi.trim()})`;
      }
      return (q.answer_en || q.answer_hi || '').trim();
    })
    .filter((word) => word.length > 0 && word.length <= 45);

  // Deduplicate case-insensitively while preserving display text
  const seen = new Set<string>();
  const unique: string[] = [];
  for (const w of rawWords) {
    const key = w.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      unique.push(w);
    }
  }

  if (unique.length < 2) return [];
  return deterministicShuffle(unique, section.id);
}
