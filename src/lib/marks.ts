import type { DocumentQuestion } from '@/types/document';

function roundMarks(value: number): number {
  return Math.round(value * 100) / 100;
}

export function calculateQuestionMarks(question: Pick<DocumentQuestion, 'marks'>): number {
  if (!Number.isFinite(question.marks) || question.marks < 0) return 0;
  return roundMarks(question.marks);
}

export function calculateSectionMarks(questions: ReadonlyArray<Pick<DocumentQuestion, 'marks'>>): number {
  const total = questions.reduce((sum, q) => sum + calculateQuestionMarks(q), 0);
  return roundMarks(total);
}

export function recalculateDocumentMarks<
  T extends { section_marks: number; questions: ReadonlyArray<Pick<DocumentQuestion, 'marks'>> },
>(sections: ReadonlyArray<T>): { sections: T[]; totalMarks: number } {
  const updatedSections = sections.map((section) => ({
    ...section,
    section_marks: calculateSectionMarks(section.questions),
  }));

  const totalMarks = roundMarks(
    updatedSections.reduce((sum, section) => sum + section.section_marks, 0),
  );

  return { sections: updatedSections, totalMarks };
}
