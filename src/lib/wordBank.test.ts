import { describe, expect, it } from 'vitest';
import { getSectionFillInBlankWordBank } from './wordBank';

describe('getSectionFillInBlankWordBank', () => {
  it('returns shuffled unique answers deterministically for fill_in_blanks sections', () => {
    const section = {
      id: 'sec-fill-1',
      questions: [
        {
          id: '1',
          section_id: 'sec-fill-1',
          document_id: 'doc-1',
          sort_order: 0,
          question_type: 'fill_in_blanks' as const,
          prompt_en: 'The sun rises in the ____.',
          payload: {},
          answer_en: 'East',
          marking_scheme: [],
          marks: 1,
          difficulty: 'easy' as const,
        },
        {
          id: '2',
          section_id: 'sec-fill-1',
          document_id: 'doc-1',
          sort_order: 1,
          question_type: 'fill_in_blanks' as const,
          prompt_en: 'Leaves are usually ____ in colour.',
          payload: {},
          answer_en: 'Green',
          marking_scheme: [],
          marks: 1,
          difficulty: 'easy' as const,
        },
        {
          id: '3',
          section_id: 'sec-fill-1',
          document_id: 'doc-1',
          sort_order: 2,
          question_type: 'fill_in_blanks' as const,
          prompt_en: 'Water freezes into ____.',
          payload: {},
          answer_en: 'Ice',
          marking_scheme: [],
          marks: 1,
          difficulty: 'easy' as const,
        },
      ],
    };

    const first = getSectionFillInBlankWordBank(section, 'en');
    const second = getSectionFillInBlankWordBank(section, 'en');
    expect(first).toEqual(second); // stable order across renders & exports
    expect(first.sort()).toEqual(['East', 'Green', 'Ice']);
  });
});
