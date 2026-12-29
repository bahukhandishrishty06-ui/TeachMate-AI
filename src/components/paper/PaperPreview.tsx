import { useState } from 'react';
import { CheckCircle2, ClipboardList, FileText, Printer } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { DOCUMENT_TYPE_LABELS } from '@/lib/constants';
import { formatMarks } from '@/lib/utils';
import type { DocumentQuestion, TeachingDocument } from '@/types/document';

type PreviewTab = 'paper' | 'answers' | 'marking';

interface PaperPreviewProps {
  document: TeachingDocument;
  onStartNew?: () => void;
}

function renderQuestionPayload(question: DocumentQuestion) {
  const payload = question.payload ?? {};

  if (Array.isArray(payload.passage) || typeof payload.passage === 'string') {
    const passageText = Array.isArray(payload.passage)
      ? payload.passage.join('\n')
      : String(payload.passage);
    return (
      <div className="mt-2 rounded-xl border border-border/80 bg-background/80 p-3.5 text-sm leading-relaxed whitespace-pre-line">
        {passageText}
      </div>
    );
  }

  if (Array.isArray(payload.options) && payload.options.length > 0) {
    return (
      <div className="mt-2 grid gap-1.5 sm:grid-cols-2">
        {payload.options.map((opt, idx) => (
          <div key={`${question.id}-opt-${idx}`} className="text-sm text-foreground/90">
            <span className="font-semibold mr-1.5">
              {String.fromCharCode(65 + idx)}.
            </span>
            <span>{String(opt)}</span>
          </div>
        ))}
      </div>
    );
  }

  if (Array.isArray(payload.left_items) && Array.isArray(payload.right_items)) {
    const rowCount = Math.max(payload.left_items.length, payload.right_items.length);
    return (
      <div className="mt-2 overflow-hidden rounded-xl border border-border/80">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-muted/60 text-left text-xs font-semibold text-muted-foreground">
              <th className="px-3 py-2 w-1/2">Column A</th>
              <th className="px-3 py-2 w-1/2 border-l border-border/80">Column B</th>
            </tr>
          </thead>
          <tbody>
            {Array.from({ length: rowCount }).map((_, idx) => (
              <tr key={`${question.id}-match-${idx}`} className="border-t border-border/60">
                <td className="px-3 py-2">
                  {payload.left_items && idx < (payload.left_items as unknown[]).length
                    ? `${idx + 1}. ${String((payload.left_items as unknown[])[idx])}`
                    : ''}
                </td>
                <td className="px-3 py-2 border-l border-border/60">
                  {payload.right_items && idx < (payload.right_items as unknown[]).length
                    ? `${String.fromCharCode(97 + idx)}. ${String((payload.right_items as unknown[])[idx])}`
                    : ''}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }

  if (Array.isArray(payload.trace_items) && payload.trace_items.length > 0) {
    return (
      <div className="mt-3 flex flex-wrap gap-3">
        {payload.trace_items.map((item, idx) => (
          <div
            key={`${question.id}-trace-${idx}`}
            className="flex h-14 min-w-[3.5rem] items-center justify-center rounded-xl border-2 border-dashed border-muted-foreground/40 px-3 font-display text-2xl font-bold text-muted-foreground/50 tracking-widest"
          >
            {String(item)}
          </div>
        ))}
      </div>
    );
  }

  if (typeof payload.count === 'number' && payload.count > 0) {
    const count = Math.min(20, Math.round(payload.count));
    return (
      <div className="mt-3 flex flex-wrap items-center gap-2 rounded-xl border border-dashed border-border p-3">
        {Array.from({ length: count }).map((_, idx) => (
          <span
            key={`${question.id}-count-${idx}`}
            className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-pastel-butter text-pastel-butter-ink text-xs font-semibold"
          >
            ★
          </span>
        ))}
        <span className="ml-2 text-xs text-muted-foreground">
          (Count the {typeof payload.object_name === 'string' ? payload.object_name : 'objects'}: ______)
        </span>
      </div>
    );
  }

  if (question.question_type === 'drawing_colouring') {
    return (
      <div className="mt-3 flex h-32 items-center justify-center rounded-xl border-2 border-dashed border-border text-xs text-muted-foreground">
        {typeof payload.drawing_hint === 'string'
          ? `Drawing space: ${payload.drawing_hint}`
          : 'Draw and colour in this box'}
      </div>
    );
  }

  return null;
}

export function PaperPreview({ document, onStartNew }: PaperPreviewProps) {
  const [tab, setTab] = useState<PreviewTab>('paper');

  const isBilingual = document.language === 'bilingual';
  const showHindi = document.language === 'hi' || isBilingual;

  let questionCounter = 0;

  return (
    <div className="space-y-5">
      {/* Toolbar (hidden when printing) */}
      <div className="no-print flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between rounded-2xl border border-border bg-card p-3 shadow-soft">
        <div className="flex flex-wrap gap-1.5">
          {[
            { id: 'paper' as const, label: 'Question Paper', icon: FileText },
            { id: 'answers' as const, label: 'Answer Key', icon: CheckCircle2 },
            { id: 'marking' as const, label: 'Marking Scheme', icon: ClipboardList },
          ].map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs sm:text-sm font-medium transition-colors ${
                tab === id
                  ? 'bg-pastel-sage text-pastel-sage-ink'
                  : 'text-muted-foreground hover:bg-muted hover:text-foreground'
              }`}
            >
              <Icon className="h-4 w-4" />
              <span>{label}</span>
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          {onStartNew && (
            <Button variant="outline" size="sm" onClick={onStartNew}>
              Create Another
            </Button>
          )}
          <Button size="sm" onClick={() => window.print()}>
            <Printer className="h-4 w-4" />
            Print / Save PDF
          </Button>
        </div>
      </div>

      {/* Printable A4 Sheet */}
      <article className="mx-auto max-w-[210mm] rounded-2xl border border-border bg-white p-6 sm:p-10 shadow-soft print:shadow-none print:border-0 print:p-0 print:rounded-none">
        {/* Paper Header */}
        <header className="border-b-2 border-foreground/80 pb-4 text-center space-y-1.5">
          {document.school_name && (
            <p className="font-display text-lg sm:text-xl font-bold uppercase tracking-wide text-foreground">
              {document.school_name}
            </p>
          )}
          <h2 className="font-display text-base sm:text-lg font-bold text-foreground">
            {document.title}
            {tab === 'answers' ? ' — Answer Key' : tab === 'marking' ? ' — Marking Scheme' : ''}
          </h2>
          <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 pt-1 text-xs sm:text-sm font-medium text-foreground/85">
            <span>Class: {document.class_level}</span>
            <span>Subject: {document.subject}</span>
            <span>Type: {DOCUMENT_TYPE_LABELS[document.doc_type]}</span>
            {document.set_label && <span>Set: {document.set_label}</span>}
            {document.duration_minutes ? <span>Time: {document.duration_minutes} mins</span> : null}
            <span>Max Marks: {formatMarks(document.total_marks)}</span>
          </div>
        </header>

        {/* Student Info Line (Question Paper tab only) */}
        {tab === 'paper' && (
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 border-b border-border py-3 text-xs sm:text-sm text-foreground/80">
            <div>Name: _____________________</div>
            <div>Roll No: ____________</div>
            <div className="col-span-2 sm:col-span-1">Date: ______________</div>
          </div>
        )}

        {/* General Instructions */}
        {tab === 'paper' && (document.instructions_en || document.instructions_hi) && (
          <div className="mt-4 rounded-xl bg-muted/40 p-3 text-xs sm:text-sm space-y-1">
            <p className="font-semibold text-foreground">Instructions:</p>
            {document.instructions_en && (
              <p className="text-foreground/85">{document.instructions_en}</p>
            )}
            {showHindi && document.instructions_hi && (
              <p className="font-devanagari text-foreground/85">{document.instructions_hi}</p>
            )}
          </div>
        )}

        {/* Sections */}
        <div className="mt-6 space-y-7">
          {document.sections.map((section) => (
            <section key={section.id} className="space-y-4">
              <div className="flex items-baseline justify-between gap-4 border-b border-border pb-1.5">
                <div>
                  <h3 className="font-display text-sm sm:text-base font-bold text-foreground">
                    {section.title_en}
                  </h3>
                  {showHindi && section.title_hi && section.title_hi !== section.title_en && (
                    <p className="font-devanagari text-sm font-medium text-foreground/80">
                      {section.title_hi}
                    </p>
                  )}
                </div>
                <span className="shrink-0 text-xs sm:text-sm font-semibold text-foreground/85">
                  [{formatMarks(section.section_marks)} {section.section_marks === 1 ? 'Mark' : 'Marks'}]
                </span>
              </div>

              <div className="space-y-4">
                {section.questions.map((q) => {
                  questionCounter += 1;
                  return (
                    <div key={q.id} className="print-avoid-break space-y-1.5">
                      <div className="flex items-start justify-between gap-4">
                        <div className="space-y-0.5 text-sm leading-relaxed text-foreground">
                          <p>
                            <span className="font-semibold mr-1.5">Q{questionCounter}.</span>
                            <span>{q.prompt_en}</span>
                          </p>
                          {showHindi && q.prompt_hi && q.prompt_hi !== q.prompt_en && (
                            <p className="font-devanagari pl-6 text-foreground/85">{q.prompt_hi}</p>
                          )}
                        </div>
                        <span className="shrink-0 text-xs font-semibold text-muted-foreground">
                          ({formatMarks(q.marks)})
                        </span>
                      </div>

                      {tab === 'paper' && <div className="pl-6">{renderQuestionPayload(q)}</div>}

                      {tab === 'answers' && (
                        <div className="ml-6 rounded-xl bg-pastel-sage/50 px-3.5 py-2 text-sm space-y-0.5">
                          <p>
                            <span className="font-semibold text-pastel-sage-ink">Answer: </span>
                            <span>{q.answer_en || 'Teacher-evaluated response.'}</span>
                          </p>
                          {showHindi && q.answer_hi && q.answer_hi !== q.answer_en && (
                            <p className="font-devanagari text-foreground/85">{q.answer_hi}</p>
                          )}
                        </div>
                      )}

                      {tab === 'marking' && (
                        <div className="ml-6 rounded-xl bg-pastel-sky/50 px-3.5 py-2.5 text-xs sm:text-sm space-y-1.5">
                          {q.marking_scheme.length > 0 ? (
                            <ul className="space-y-1">
                              {q.marking_scheme.map((step, sIdx) => (
                                <li key={`${q.id}-ms-${sIdx}`} className="flex items-center justify-between gap-3">
                                  <span>• {step.point}</span>
                                  <Badge variant="sky">{formatMarks(step.marks)} m</Badge>
                                </li>
                              ))}
                            </ul>
                          ) : (
                            <p className="text-muted-foreground">
                              Award {formatMarks(q.marks)} mark(s) for a correct and complete answer.
                            </p>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          ))}
        </div>

        {/* Footer Disclaimer */}
        {document.show_curriculum_disclaimer && (
          <footer className="mt-10 border-t border-border/70 pt-3 text-center text-[11px] text-muted-foreground">
            Generated with TeachMate AI. Please review questions and answers before classroom use.
          </footer>
        )}
      </article>
    </div>
  );
}
