function roundMarks(value: number): number {
  return Math.round(value * 100) / 100;
}

export function calculateSectionMarks(questions: ReadonlyArray<{ marks: number }>): number {
  const sum = questions.reduce((acc, q) => {
    const val = Number.isFinite(q.marks) && q.marks >= 0 ? q.marks : 0;
    return acc + roundMarks(val);
  }, 0);
  return roundMarks(sum);
}

export function recalculateDocumentMarks<
  T extends { section_marks: number; questions: ReadonlyArray<{ marks: number }> },
>(sections: ReadonlyArray<T>): { sections: T[]; totalMarks: number } {
  const updatedSections = sections.map((section) => ({
    ...section,
    section_marks: calculateSectionMarks(section.questions),
  }));

  const totalMarks = roundMarks(
    updatedSections.reduce((acc, section) => acc + section.section_marks, 0),
  );

  return { sections: updatedSections, totalMarks };
}
