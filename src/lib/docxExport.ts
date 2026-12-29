import {
  AlignmentType,
  BorderStyle,
  Document,
  HeadingLevel,
  Packer,
  PageBreak,
  Paragraph,
  Table,
  TableCell,
  TableRow,
  TextRun,
  WidthType,
} from 'docx';
import { saveAs } from 'file-saver';
import { DOCUMENT_TYPE_LABELS } from '@/lib/constants';
import { formatMarks } from '@/lib/utils';
import { getSectionFillInBlankWordBank } from '@/lib/wordBank';
import type { DocumentQuestion, TeachingDocument } from '@/types/document';

const LATIN_FONT = 'Calibri';
const DEVANAGARI_FONT = 'Noto Sans Devanagari';

function bilingualFont(isHindi = false) {
  return {
    ascii: isHindi ? DEVANAGARI_FONT : LATIN_FONT,
    hAnsi: isHindi ? DEVANAGARI_FONT : LATIN_FONT,
    cs: DEVANAGARI_FONT,
  };
}

function makeTextRun(
  text: string,
  options: { bold?: boolean; italics?: boolean; size?: number; isHindi?: boolean; color?: string } = {},
) {
  return new TextRun({
    text,
    bold: options.bold,
    italics: options.italics,
    size: options.size ?? 22, // 11pt in half-points
    color: options.color,
    font: bilingualFont(options.isHindi),
  });
}

function buildQuestionPayloadBlocks(q: DocumentQuestion): Array<Paragraph | Table> {
  const payload = q.payload ?? {};
  const blocks: Array<Paragraph | Table> = [];

  if (Array.isArray(payload.passage) || typeof payload.passage === 'string') {
    const passageText = Array.isArray(payload.passage)
      ? payload.passage.join('\n')
      : String(payload.passage);
    blocks.push(
      new Paragraph({
        indent: { left: 360 },
        spacing: { before: 80, after: 100 },
        children: [makeTextRun(passageText, { italics: true, size: 21 })],
      }),
    );
  }

  if (Array.isArray(payload.options) && payload.options.length > 0) {
    payload.options.forEach((opt, idx) => {
      blocks.push(
        new Paragraph({
          indent: { left: 540 },
          spacing: { before: 40, after: 40 },
          children: [
            makeTextRun(`${String.fromCharCode(65 + idx)}. `, { bold: true, size: 21 }),
            makeTextRun(String(opt), { size: 21 }),
          ],
        }),
      );
    });
  }

  if (Array.isArray(payload.left_items) && Array.isArray(payload.right_items)) {
    const left = payload.left_items as unknown[];
    const right = payload.right_items as unknown[];
    const rowCount = Math.max(left.length, right.length);

    const headerRow = new TableRow({
      children: ['Column A', 'Column B'].map(
        (label) =>
          new TableCell({
            width: { size: 50, type: WidthType.PERCENTAGE },
            children: [
              new Paragraph({
                children: [makeTextRun(label, { bold: true, size: 20 })],
              }),
            ],
          }),
      ),
    });

    const dataRows = Array.from({ length: rowCount }).map(
      (_, idx) =>
        new TableRow({
          children: [
            new TableCell({
              width: { size: 50, type: WidthType.PERCENTAGE },
              children: [
                new Paragraph({
                  children: [
                    makeTextRun(idx < left.length ? `${idx + 1}. ${String(left[idx])}` : '', {
                      size: 20,
                    }),
                  ],
                }),
              ],
            }),
            new TableCell({
              width: { size: 50, type: WidthType.PERCENTAGE },
              children: [
                new Paragraph({
                  children: [
                    makeTextRun(
                      idx < right.length ? `${String.fromCharCode(97 + idx)}. ${String(right[idx])}` : '',
                      { size: 20 },
                    ),
                  ],
                }),
              ],
            }),
          ],
        }),
    );

    blocks.push(
      new Table({
        width: { size: 92, type: WidthType.PERCENTAGE },
        indent: { size: 360, type: WidthType.DXA },
        borders: {
          top: { style: BorderStyle.SINGLE, size: 4, color: 'CCCCCC' },
          bottom: { style: BorderStyle.SINGLE, size: 4, color: 'CCCCCC' },
          left: { style: BorderStyle.SINGLE, size: 4, color: 'CCCCCC' },
          right: { style: BorderStyle.SINGLE, size: 4, color: 'CCCCCC' },
          insideHorizontal: { style: BorderStyle.SINGLE, size: 4, color: 'DDDDDD' },
          insideVertical: { style: BorderStyle.SINGLE, size: 4, color: 'DDDDDD' },
        },
        rows: [headerRow, ...dataRows],
      }),
    );
  }

  if (Array.isArray(payload.trace_items) && payload.trace_items.length > 0) {
    blocks.push(
      new Paragraph({
        indent: { left: 360 },
        spacing: { before: 80, after: 80 },
        children: [
          makeTextRun(`Trace: ${payload.trace_items.map(String).join('    ')}`, {
            size: 26,
            color: '666666',
          }),
        ],
      }),
    );
  }

  if (typeof payload.count === 'number' && payload.count > 0) {
    const obj = typeof payload.object_name === 'string' ? payload.object_name : 'objects';
    blocks.push(
      new Paragraph({
        indent: { left: 360 },
        spacing: { before: 60, after: 80 },
        children: [
          makeTextRun(`Count the ${obj}:  ${'★  '.repeat(Math.min(20, Math.round(payload.count)))}  [ ____ ]`, {
            size: 22,
          }),
        ],
      }),
    );
  }

  if (q.question_type === 'drawing_colouring') {
    const hint = typeof payload.drawing_hint === 'string' ? payload.drawing_hint : 'Draw and colour here';
    blocks.push(
      new Paragraph({
        indent: { left: 360 },
        spacing: { before: 80, after: 200 },
        children: [makeTextRun(`[ Drawing box: ${hint} ]`, { italics: true, color: '666666', size: 20 })],
      }),
    );
  }

  return blocks;
}

export async function exportDocumentToWord(doc: TeachingDocument): Promise<void> {
  const showHindi = doc.language === 'hi' || doc.language === 'bilingual';
  const children: Array<Paragraph | Table> = [];

  // Header
  if (doc.school_name) {
    children.push(
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { after: 60 },
        children: [makeTextRun(doc.school_name.toUpperCase(), { bold: true, size: 28 })],
      }),
    );
  }

  children.push(
    new Paragraph({
      alignment: AlignmentType.CENTER,
      heading: HeadingLevel.HEADING_1,
      spacing: { after: 80 },
      children: [makeTextRun(doc.title, { bold: true, size: 26 })],
    }),
  );

  const metaParts = [
    `Class: ${doc.class_level}`,
    `Subject: ${doc.subject}`,
    `Type: ${DOCUMENT_TYPE_LABELS[doc.doc_type]}`,
    doc.set_label ? `Set: ${doc.set_label}` : null,
    doc.duration_minutes ? `Time: ${doc.duration_minutes} mins` : null,
    `Max Marks: ${formatMarks(doc.total_marks)}`,
  ].filter(Boolean);

  children.push(
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 140 },
      border: { bottom: { style: BorderStyle.SINGLE, size: 8, color: '333333' } },
      children: [makeTextRun(metaParts.join('   |   '), { bold: true, size: 20 })],
    }),
  );

  // Student info row
  children.push(
    new Paragraph({
      spacing: { before: 120, after: 140 },
      children: [
        makeTextRun('Name: ______________________    Roll No: _________    Date: ____________', {
          size: 20,
        }),
      ],
    }),
  );

  // Instructions
  if (doc.instructions_en || doc.instructions_hi) {
    children.push(
      new Paragraph({
        spacing: { after: 40 },
        children: [makeTextRun('Instructions:', { bold: true, size: 20 })],
      }),
    );
    if (doc.instructions_en) {
      children.push(
        new Paragraph({
          spacing: { after: 40 },
          children: [makeTextRun(doc.instructions_en, { size: 20 })],
        }),
      );
    }
    if (showHindi && doc.instructions_hi) {
      children.push(
        new Paragraph({
          spacing: { after: 100 },
          children: [makeTextRun(doc.instructions_hi, { size: 20, isHindi: true })],
        }),
      );
    }
  }

  // Question Paper Sections
  let qCounter = 0;
  for (const section of doc.sections) {
    children.push(
      new Paragraph({
        spacing: { before: 220, after: 80 },
        border: { bottom: { style: BorderStyle.SINGLE, size: 4, color: 'BBBBBB' } },
        children: [
          makeTextRun(
            `${section.title_en}   [${formatMarks(section.section_marks)} Marks]`,
            { bold: true, size: 23 },
          ),
        ],
      }),
    );

    if (showHindi && section.title_hi && section.title_hi !== section.title_en) {
      children.push(
        new Paragraph({
          spacing: { after: 80 },
          children: [makeTextRun(section.title_hi, { bold: true, size: 21, isHindi: true })],
        }),
      );
    }

    const wordBank = getSectionFillInBlankWordBank(section, doc.language);
    if (wordBank.length > 0) {
      children.push(
        new Paragraph({
          spacing: { before: 80, after: 100 },
          border: {
            top: { style: BorderStyle.SINGLE, size: 4, color: '999999' },
            bottom: { style: BorderStyle.SINGLE, size: 4, color: '999999' },
            left: { style: BorderStyle.SINGLE, size: 4, color: '999999' },
            right: { style: BorderStyle.SINGLE, size: 4, color: '999999' },
          },
          children: [
            makeTextRun(
              doc.language === 'hi'
                ? 'सहायता बॉक्स:  '
                : doc.language === 'bilingual'
                  ? 'Word Bank / सहायता बॉक्स:  '
                  : 'Word Bank:  ',
              { bold: true, size: 21, isHindi: doc.language === 'hi' },
            ),
            makeTextRun(wordBank.join('   |   '), {
              size: 21,
              isHindi: doc.language === 'hi',
            }),
          ],
        }),
      );
    }

    for (const q of section.questions) {
      qCounter += 1;
      children.push(
        new Paragraph({
          spacing: { before: 120, after: 40 },
          children: [
            makeTextRun(`Q${qCounter}. `, { bold: true, size: 22 }),
            makeTextRun(q.prompt_en, { size: 22 }),
            makeTextRun(`   (${formatMarks(q.marks)})`, { bold: true, size: 20, color: '555555' }),
          ],
        }),
      );

      if (showHindi && q.prompt_hi && q.prompt_hi !== q.prompt_en) {
        children.push(
          new Paragraph({
            indent: { left: 360 },
            spacing: { after: 40 },
            children: [makeTextRun(q.prompt_hi, { size: 21, isHindi: true })],
          }),
        );
      }

      children.push(...buildQuestionPayloadBlocks(q));
    }
  }

  // Separate Page: Answer Key & Marking Scheme
  children.push(new Paragraph({ children: [new PageBreak()] }));
  children.push(
    new Paragraph({
      alignment: AlignmentType.CENTER,
      heading: HeadingLevel.HEADING_1,
      spacing: { after: 160 },
      border: { bottom: { style: BorderStyle.SINGLE, size: 6, color: '333333' } },
      children: [makeTextRun(`${doc.title} — Answer Key & Marking Scheme`, { bold: true, size: 24 })],
    }),
  );

  let aCounter = 0;
  for (const section of doc.sections) {
    children.push(
      new Paragraph({
        spacing: { before: 160, after: 60 },
        children: [makeTextRun(section.title_en, { bold: true, size: 22 })],
      }),
    );

    for (const q of section.questions) {
      aCounter += 1;
      children.push(
        new Paragraph({
          spacing: { before: 60, after: 30 },
          children: [
            makeTextRun(`Q${aCounter}. `, { bold: true, size: 21 }),
            makeTextRun(q.answer_en || 'Teacher-evaluated response.', { size: 21 }),
            makeTextRun(`   [${formatMarks(q.marks)} marks]`, { size: 19, color: '555555' }),
          ],
        }),
      );

      if (showHindi && q.answer_hi && q.answer_hi !== q.answer_en) {
        children.push(
          new Paragraph({
            indent: { left: 360 },
            spacing: { after: 30 },
            children: [makeTextRun(q.answer_hi, { size: 20, isHindi: true })],
          }),
        );
      }

      if (q.marking_scheme.length > 0) {
        q.marking_scheme.forEach((step) => {
          children.push(
            new Paragraph({
              indent: { left: 540 },
              spacing: { after: 20 },
              children: [
                makeTextRun(`• ${step.point} (${formatMarks(step.marks)} m)`, {
                  size: 19,
                  color: '4B5563',
                }),
              ],
            }),
          );
        });
      }
    }
  }

  if (doc.show_curriculum_disclaimer) {
    children.push(
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { before: 300 },
        children: [
          makeTextRun(
            'Generated with TeachMate AI. Please review questions and answers before classroom use.',
            { italics: true, size: 18, color: '777777' },
          ),
        ],
      }),
    );
  }

  const wordDoc = new Document({
    sections: [{ children }],
  });

  const blob = await Packer.toBlob(wordDoc);
  const safeName = doc.title.replace(/[^a-z0-9\-_]+/gi, '-').replace(/^-|-$/g, '').toLowerCase() || 'teachmate-paper';
  saveAs(blob, `${safeName}.docx`);
}
