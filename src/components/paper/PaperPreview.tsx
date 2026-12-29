import { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  BookmarkPlus,
  Check,
  CheckCircle2,
  ClipboardList,
  Download,
  FileText,
  Loader2,
  Pencil,
  Printer,
  RefreshCw,
  Save,
  Trash2,
  X,
} from 'lucide-react';
import { renderEarlyLearningActivity } from '@/components/activities/EarlyLearningActivities';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { api } from '@/lib/apiClient';
import { DOCUMENT_TYPE_LABELS } from '@/lib/constants';
import { exportDocumentToWord } from '@/lib/docxExport';
import { recalculateDocumentMarks } from '@/lib/marks';
import { formatMarks } from '@/lib/utils';
import { getSectionFillInBlankWordBank } from '@/lib/wordBank';
import type { DocumentQuestion, TeachingDocument } from '@/types/document';

type PreviewTab = 'paper' | 'answers' | 'marking';

interface PaperPreviewProps {
  document: TeachingDocument;
  onStartNew?: () => void;
  onDocumentChange?: (updated: TeachingDocument) => void;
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
            <span className="font-semibold mr-1.5">{String.fromCharCode(65 + idx)}.</span>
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

  const earlyActivity = renderEarlyLearningActivity(question);
  if (earlyActivity) {
    return earlyActivity;
  }

  return null;
}

export function PaperPreview({ document: initialDoc, onStartNew, onDocumentChange }: PaperPreviewProps) {
  const [doc, setDoc] = useState<TeachingDocument>(initialDoc);
  const [tab, setTab] = useState<PreviewTab>('paper');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftPromptEn, setDraftPromptEn] = useState('');
  const [draftPromptHi, setDraftPromptHi] = useState('');
  const [draftAnswerEn, setDraftAnswerEn] = useState('');
  const [draftMarks, setDraftMarks] = useState('1');
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [exportingWord, setExportingWord] = useState(false);
  const [generatingSet, setGeneratingSet] = useState<'B' | 'C' | null>(null);
  const [setVariants, setSetVariants] = useState<Partial<Record<'A' | 'B' | 'C', TeachingDocument>>>({
    [initialDoc.set_label ?? 'A']: initialDoc,
  });
  const [regenId, setRegenId] = useState<string | null>(null);
  const [savedBankIds, setSavedBankIds] = useState<Set<string>>(new Set());
  const [notice, setNotice] = useState<string | null>(null);

  const isBilingual = doc.language === 'bilingual';
  const showHindi = doc.language === 'hi' || isBilingual;

  const commitDocUpdate = (nextSections: TeachingDocument['sections']) => {
    const { sections: recalculated, totalMarks } = recalculateDocumentMarks(nextSections);
    const updated: TeachingDocument = {
      ...doc,
      sections: recalculated,
      total_marks: totalMarks,
    };
    setDoc(updated);
    setDirty(true);
    onDocumentChange?.(updated);
  };

  const startEdit = (q: DocumentQuestion) => {
    setEditingId(q.id);
    setDraftPromptEn(q.prompt_en);
    setDraftPromptHi(q.prompt_hi ?? '');
    setDraftAnswerEn(q.answer_en ?? '');
    setDraftMarks(String(q.marks));
  };

  const saveEdit = (sectionId: string, questionId: string) => {
    const numericMarks = Math.max(0, Number(draftMarks) || 0);
    const nextSections = doc.sections.map((sec) =>
      sec.id !== sectionId
        ? sec
        : {
            ...sec,
            questions: sec.questions.map((q) =>
              q.id !== questionId
                ? q
                : {
                    ...q,
                    prompt_en: draftPromptEn.trim() || q.prompt_en,
                    prompt_hi: draftPromptHi.trim() || null,
                    answer_en: draftAnswerEn.trim() || null,
                    marks: numericMarks,
                  },
            ),
          },
    );
    commitDocUpdate(nextSections);
    setEditingId(null);
  };

  const deleteQuestion = (sectionId: string, questionId: string) => {
    const nextSections = doc.sections.map((sec) =>
      sec.id !== sectionId
        ? sec
        : { ...sec, questions: sec.questions.filter((q) => q.id !== questionId) },
    );
    commitDocUpdate(nextSections);
  };

  const moveQuestion = (sectionId: string, index: number, direction: -1 | 1) => {
    const nextSections = doc.sections.map((sec) => {
      if (sec.id !== sectionId) return sec;
      const target = index + direction;
      if (target < 0 || target >= sec.questions.length) return sec;
      const copy = [...sec.questions];
      const [item] = copy.splice(index, 1);
      copy.splice(target, 0, item);
      return { ...sec, questions: copy };
    });
    commitDocUpdate(nextSections);
  };

  const regenerateOne = async (sectionId: string, q: DocumentQuestion) => {
    setRegenId(q.id);
    setNotice(null);
    try {
      const existingPrompts = doc.sections.flatMap((s) =>
        s.questions.flatMap((item) => {
          const list = [item.prompt_en];
          if (item.prompt_hi && item.prompt_hi !== item.prompt_en) {
            list.push(item.prompt_hi);
          }
          return list;
        }),
      );
      const { question: fresh } = await api.regenerateQuestion({
        class_level: doc.class_level,
        subject: doc.subject,
        topic: doc.topic || doc.title,
        language: doc.language,
        question_type: q.question_type,
        difficulty: q.difficulty,
        marks: q.marks,
        existing_prompts: existingPrompts,
      });

      const nextSections = doc.sections.map((sec) =>
        sec.id !== sectionId
          ? sec
          : {
              ...sec,
              questions: sec.questions.map((item) =>
                item.id !== q.id ? item : { ...item, ...fresh },
              ),
            },
      );
      commitDocUpdate(nextSections);
      setNotice('Question regenerated. Remember to click Save Changes.');
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Could not regenerate this question.');
    } finally {
      setRegenId(null);
    }
  };

  const saveToBank = async (q: DocumentQuestion) => {
    setNotice(null);
    try {
      await api.saveToQuestionBank({
        class_level: doc.class_level,
        subject: doc.subject,
        topic: doc.topic,
        language: doc.language,
        question_type: q.question_type,
        difficulty: q.difficulty,
        prompt_en: q.prompt_en,
        prompt_hi: q.prompt_hi,
        payload: q.payload,
        answer_en: q.answer_en,
        answer_hi: q.answer_hi,
        marking_scheme: q.marking_scheme,
        default_marks: q.marks,
      });
      setSavedBankIds((prev) => new Set(prev).add(q.id));
      setNotice('Saved question to your Question Bank.');
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Could not save to Question Bank.');
    }
  };

  const persistChanges = async () => {
    setSaving(true);
    setNotice(null);
    try {
      const { document: saved } = await api.updateDocument(doc.id, {
        title: doc.title,
        sections: doc.sections,
      });
      setDoc(saved);
      setDirty(false);
      onDocumentChange?.(saved);
      setNotice('Changes saved to your library.');
    } catch (err) {
      setNotice(
        err instanceof Error
          ? err.message
          : 'Could not save changes. Configure Supabase to persist edits.',
      );
    } finally {
      setSaving(false);
    }
  };

  const handleSelectOrCreateSet = async (label: 'A' | 'B' | 'C') => {
    const existing = setVariants[label];
    if (existing) {
      setDoc(existing);
      setDirty(false);
      setNotice(`Viewing Set ${label}.`);
      return;
    }
    if (label === 'A') return;

    setGeneratingSet(label);
    setNotice(null);
    try {
      const baseDoc = setVariants.A ?? doc;
      const { document: variant, saved } = await api.generateSetVariant({
        parent_document_id: baseDoc.id,
        set_label: label,
        title: baseDoc.title,
        doc_type: baseDoc.doc_type,
        class_level: baseDoc.class_level,
        subject: baseDoc.subject,
        topic: baseDoc.topic,
        language: baseDoc.language,
        difficulty: baseDoc.difficulty,
        school_name: baseDoc.school_name,
        duration_minutes: baseDoc.duration_minutes,
        show_curriculum_disclaimer: baseDoc.show_curriculum_disclaimer,
        sections: baseDoc.sections.map((sec) => ({
          title_en: sec.title_en,
          title_hi: sec.title_hi,
          questions: sec.questions.map((q) => ({
            question_type: q.question_type,
            marks: q.marks,
            difficulty: q.difficulty,
            prompt_en: q.prompt_en,
          })),
        })),
      });

      setSetVariants((prev) => ({ ...prev, [label]: variant }));
      setDoc(variant);
      setDirty(false);
      setNotice(
        saved
          ? `Set ${label} generated and saved to your library.`
          : `Set ${label} generated and ready to print or export.`,
      );
    } catch (err) {
      setNotice(err instanceof Error ? err.message : `Could not generate Set ${label}.`);
    } finally {
      setGeneratingSet(null);
    }
  };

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

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center rounded-xl border border-border bg-background p-0.5">
            {(['A', 'B', 'C'] as const).map((label) => {
              const isActive = (doc.set_label ?? 'A') === label;
              const exists = Boolean(setVariants[label]);
              const isBusy = generatingSet === label;
              return (
                <button
                  key={label}
                  type="button"
                  disabled={generatingSet !== null}
                  onClick={() => void handleSelectOrCreateSet(label)}
                  title={exists ? `View Set ${label}` : `Generate parallel Set ${label}`}
                  className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors ${
                    isActive
                      ? 'bg-pastel-sky text-pastel-sky-ink'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  {isBusy ? '…' : exists ? `Set ${label}` : `+${label}`}
                </button>
              );
            })}
          </div>
          {dirty && (
            <Button variant="secondary" size="sm" onClick={persistChanges} disabled={saving}>
              <Save className="h-4 w-4" />
              {saving ? 'Saving…' : 'Save Changes'}
            </Button>
          )}
          {onStartNew && (
            <Button variant="outline" size="sm" onClick={onStartNew}>
              Create Another
            </Button>
          )}
          <Button
            variant="outline"
            size="sm"
            disabled={exportingWord}
            onClick={async () => {
              setExportingWord(true);
              try {
                await exportDocumentToWord(doc);
              } catch (err) {
                setNotice(err instanceof Error ? err.message : 'Word export failed.');
              } finally {
                setExportingWord(false);
              }
            }}
          >
            <Download className="h-4 w-4" />
            {exportingWord ? 'Exporting…' : 'Word (.docx)'}
          </Button>
          <Button size="sm" onClick={() => window.print()}>
            <Printer className="h-4 w-4" />
            Print / Save PDF
          </Button>
        </div>
      </div>

      {notice && (
        <div className="no-print rounded-xl border border-border bg-pastel-butter/70 px-4 py-2 text-xs sm:text-sm text-pastel-butter-ink">
          {notice}
        </div>
      )}

      {/* Printable A4 Sheet */}
      <article className="mx-auto max-w-[210mm] rounded-2xl border border-border bg-white p-6 sm:p-10 shadow-soft print:shadow-none print:border-0 print:p-0 print:rounded-none">
        {/* Paper Header */}
        <header className="border-b-2 border-foreground/80 pb-4 text-center space-y-1.5">
          {doc.school_name && (
            <p className="font-display text-lg sm:text-xl font-bold uppercase tracking-wide text-foreground">
              {doc.school_name}
            </p>
          )}
          <h2 className="font-display text-base sm:text-lg font-bold text-foreground">
            {doc.title}
            {tab === 'answers' ? ' — Answer Key' : tab === 'marking' ? ' — Marking Scheme' : ''}
          </h2>
          <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 pt-1 text-xs sm:text-sm font-medium text-foreground/85">
            <span>Class: {doc.class_level}</span>
            <span>Subject: {doc.subject}</span>
            <span>Type: {DOCUMENT_TYPE_LABELS[doc.doc_type]}</span>
            {doc.set_label && <span>Set: {doc.set_label}</span>}
            {doc.duration_minutes ? <span>Time: {doc.duration_minutes} mins</span> : null}
            <span>Max Marks: {formatMarks(doc.total_marks)}</span>
          </div>
        </header>

        {/* Student Info Line */}
        {tab === 'paper' && (
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 border-b border-border py-3 text-xs sm:text-sm text-foreground/80">
            <div>Name: _____________________</div>
            <div>Roll No: ____________</div>
            <div className="col-span-2 sm:col-span-1">Date: ______________</div>
          </div>
        )}

        {/* General Instructions */}
        {tab === 'paper' && (doc.instructions_en || doc.instructions_hi) && (
          <div className="mt-4 rounded-xl bg-muted/40 p-3 text-xs sm:text-sm space-y-1">
            <p className="font-semibold text-foreground">Instructions:</p>
            {doc.instructions_en && <p className="text-foreground/85">{doc.instructions_en}</p>}
            {showHindi && doc.instructions_hi && (
              <p className="font-devanagari text-foreground/85">{doc.instructions_hi}</p>
            )}
          </div>
        )}

        {/* Sections */}
        <div className="mt-6 space-y-7">
          {doc.sections.map((section) => (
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
                {tab === 'paper' && (() => {
                  const wordBank = getSectionFillInBlankWordBank(section, doc.language);
                  if (wordBank.length === 0) return null;
                  return (
                    <div className="print-avoid-break rounded-xl border border-foreground/30 bg-pastel-butter/40 px-4 py-3 text-xs sm:text-sm">
                      <p className="font-semibold text-foreground mb-1.5">
                        {doc.language === 'hi'
                          ? 'सहायता बॉक्स (सही शब्द चुनकर लिखिए):'
                          : doc.language === 'bilingual'
                            ? 'Word Bank / सहायता बॉक्स (Choose the correct answer):'
                            : 'Word Bank (Choose the correct answer):'}
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {wordBank.map((word, idx) => (
                          <span
                            key={`${section.id}-wb-${idx}`}
                            className="inline-flex items-center rounded-lg border border-foreground/25 bg-white px-2.5 py-1 text-xs sm:text-sm font-medium text-foreground"
                          >
                            {word}
                          </span>
                        ))}
                      </div>
                    </div>
                  );
                })()}
                {section.questions.map((q, qIdx) => {
                  questionCounter += 1;
                  const isEditing = editingId === q.id;
                  const isSavedToBank = savedBankIds.has(q.id);

                  return (
                    <div
                      key={q.id}
                      className="group print-avoid-break rounded-xl p-2 -mx-2 hover:bg-muted/30 print:hover:bg-transparent transition-colors space-y-1.5"
                    >
                      {isEditing ? (
                        <div className="no-print space-y-2.5 rounded-xl border border-primary/30 bg-background p-3">
                          <textarea
                            rows={2}
                            value={draftPromptEn}
                            onChange={(e) => setDraftPromptEn(e.target.value)}
                            className="w-full rounded-lg border border-input bg-card px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                            placeholder="Question text (English)"
                          />
                          {showHindi && (
                            <textarea
                              rows={2}
                              value={draftPromptHi}
                              onChange={(e) => setDraftPromptHi(e.target.value)}
                              className="w-full rounded-lg border border-input bg-card px-3 py-2 text-sm font-devanagari focus:outline-none focus:ring-2 focus:ring-ring"
                              placeholder="प्रश्न (हिन्दी)"
                            />
                          )}
                          <div className="grid gap-2 sm:grid-cols-[1fr_110px]">
                            <input
                              type="text"
                              value={draftAnswerEn}
                              onChange={(e) => setDraftAnswerEn(e.target.value)}
                              className="rounded-lg border border-input bg-card px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                              placeholder="Answer key"
                            />
                            <input
                              type="number"
                              min={0}
                              step="0.5"
                              value={draftMarks}
                              onChange={(e) => setDraftMarks(e.target.value)}
                              className="rounded-lg border border-input bg-card px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                              placeholder="Marks"
                            />
                          </div>
                          <div className="flex items-center gap-2">
                            <Button size="sm" onClick={() => saveEdit(section.id, q.id)}>
                              <Check className="h-3.5 w-3.5" />
                              Apply
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => setEditingId(null)}
                            >
                              <X className="h-3.5 w-3.5" />
                              Cancel
                            </Button>
                          </div>
                        </div>
                      ) : (
                        <>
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
                                    <li
                                      key={`${q.id}-ms-${sIdx}`}
                                      className="flex items-center justify-between gap-3"
                                    >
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

                          {/* Subtle action bar (hidden on print) */}
                          <div className="no-print pl-6 pt-1 flex flex-wrap items-center gap-1 opacity-70 group-hover:opacity-100 transition-opacity">
                            <button
                              type="button"
                              onClick={() => startEdit(q)}
                              className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-medium text-muted-foreground hover:bg-muted hover:text-foreground"
                            >
                              <Pencil className="h-3 w-3" /> Edit
                            </button>
                            <button
                              type="button"
                              disabled={regenId === q.id}
                              onClick={() => regenerateOne(section.id, q)}
                              className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-medium text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-50"
                            >
                              {regenId === q.id ? (
                                <Loader2 className="h-3 w-3 animate-spin" />
                              ) : (
                                <RefreshCw className="h-3 w-3" />
                              )}
                              Regenerate
                            </button>
                            <button
                              type="button"
                              disabled={isSavedToBank}
                              onClick={() => saveToBank(q)}
                              className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-medium text-muted-foreground hover:bg-muted hover:text-foreground disabled:text-pastel-sage-ink"
                            >
                              <BookmarkPlus className="h-3 w-3" />
                              {isSavedToBank ? 'Saved' : 'Save to Bank'}
                            </button>
                            <button
                              type="button"
                              aria-label="Move question up"
                              disabled={qIdx === 0}
                              onClick={() => moveQuestion(section.id, qIdx, -1)}
                              className="rounded-lg p-1 text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-30"
                            >
                              <ArrowUp className="h-3 w-3" />
                            </button>
                            <button
                              type="button"
                              aria-label="Move question down"
                              disabled={qIdx === section.questions.length - 1}
                              onClick={() => moveQuestion(section.id, qIdx, 1)}
                              className="rounded-lg p-1 text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-30"
                            >
                              <ArrowDown className="h-3 w-3" />
                            </button>
                            <button
                              type="button"
                              aria-label="Delete question"
                              onClick={() => deleteQuestion(section.id, q.id)}
                              className="rounded-lg p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
                            >
                              <Trash2 className="h-3 w-3" />
                            </button>
                          </div>
                        </>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          ))}
        </div>

        {/* Footer Disclaimer */}
        {doc.show_curriculum_disclaimer && (
          <footer className="mt-10 border-t border-border/70 pt-3 text-center text-[11px] text-muted-foreground">
            Generated with TeachMate AI. Please review questions and answers before classroom use.
          </footer>
        )}
      </article>
    </div>
  );
}
