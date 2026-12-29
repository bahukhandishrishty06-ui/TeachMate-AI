import { describe, expect, it } from 'vitest';
import { calculateSectionMarks, recalculateDocumentMarks } from './marks';

describe('marks calculator', () => {
  it('sums integer and fractional marks accurately', () => {
    const total = calculateSectionMarks([{ marks: 0.5 }, { marks: 1.5 }, { marks: 2 }]);
    expect(total).toBe(4);
  });

  it('guards against negative or NaN marks', () => {
    const total = calculateSectionMarks([{ marks: -2 }, { marks: Number.NaN }, { marks: 3 }]);
    expect(total).toBe(3);
  });

  it('recalculates section subtotals and grand total deterministically', () => {
    const result = recalculateDocumentMarks([
      {
        section_marks: 999, // wrong value from LLM should be overwritten
        questions: [{ marks: 1 }, { marks: 1 }, { marks: 1 }],
      },
      {
        section_marks: 0,
        questions: [{ marks: 2.5 }, { marks: 2.5 }],
      },
    ]);

    expect(result.sections[0].section_marks).toBe(3);
    expect(result.sections[1].section_marks).toBe(5);
    expect(result.totalMarks).toBe(8);
  });
});
