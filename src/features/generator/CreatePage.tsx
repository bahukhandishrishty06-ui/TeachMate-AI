import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import { AlertCircle, CheckCircle2, Loader2, Sparkles } from 'lucide-react';
import { PaperPreview } from '@/components/paper/PaperPreview';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { api, type StudyMaterialSummary } from '@/lib/apiClient';
import {
  CLASS_LEVELS,
  DOCUMENT_TYPE_LABELS,
  EARLY_LEARNING_ACTIVITIES,
  isEarlyLearningClass,
  LANGUAGE_LABELS,
  PRIMARY_QUESTION_TYPES,
  SUBJECT_SUGGESTIONS,
} from '@/lib/constants';
import type {
  ClassLevel,
  ContentLanguage,
  Difficulty,
  DocumentType,
  TeachingDocument,
} from '@/types/document';

export function CreatePage() {
  const [searchParams] = useSearchParams();
  const initialType = searchParams.get('type');
  const initialClass = searchParams.get('class');

  const [docType, setDocType] = useState<DocumentType>(
    initialType === 'exam_paper' || initialType === 'quiz' ? initialType : 'worksheet',
  );
  const [classLevel, setClassLevel] = useState<ClassLevel>(
    CLASS_LEVELS.includes(initialClass as ClassLevel) ? (initialClass as ClassLevel) : 'Class 1',
  );
  const [subject, setSubject] = useState('English');
  const [topic, setTopic] = useState('');
  const [language, setLanguage] = useState<ContentLanguage>('en');
  const [difficulty, setDifficulty] = useState<Difficulty>('mixed');
  const [questionCount, setQuestionCount] = useState(10);
  const [durationMinutes, setDurationMinutes] = useState('');
  const [schoolName, setSchoolName] = useState('');
  const [extraInstructions, setExtraInstructions] = useState('');
  const [selectedTypes, setSelectedTypes] = useState<string[]>([]);
  const [readyMaterials, setReadyMaterials] = useState<StudyMaterialSummary[]>([]);
  const [selectedMaterialIds, setSelectedMaterialIds] = useState<string[]>([]);

  useEffect(() => {
    let active = true;
    api
      .listMaterials()
      .then(({ materials }) => {
        if (active) {
          setReadyMaterials(materials.filter((m) => m.extraction_status === 'ready'));
        }
      })
      .catch(() => {
        // Silent when Supabase is not configured yet
      });
    return () => {
      active = false;
    };
  }, []);

  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [generatedDoc, setGeneratedDoc] = useState<TeachingDocument | null>(null);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  const isEarly = useMemo(() => isEarlyLearningClass(classLevel), [classLevel]);
  const availableTypes = isEarly ? EARLY_LEARNING_ACTIVITIES : PRIMARY_QUESTION_TYPES;
  const subjectHints = isEarly ? SUBJECT_SUGGESTIONS.early : SUBJECT_SUGGESTIONS.primary;

  const handleClassChange = (nextClass: ClassLevel) => {
    const changedBand = isEarlyLearningClass(nextClass) !== isEarlyLearningClass(classLevel);
    setClassLevel(nextClass);
    if (changedBand) {
      setSelectedTypes([]);
    }
  };

  const toggleType = (type: string) => {
    setSelectedTypes((prev) =>
      prev.includes(type) ? prev.filter((item) => item !== type) : [...prev, type],
    );
  };

  const handleGenerate = async (e: FormEvent) => {
    e.preventDefault();
    if (!topic.trim()) {
      setError('Please enter a topic or chapter name.');
      return;
    }

    setGenerating(true);
    setError(null);
    setSavedNotice(null);

    try {
      const result = await api.generateDocument({
        doc_type: docType,
        class_level: classLevel,
        subject: subject.trim() || 'General',
        topic: topic.trim(),
        language,
        difficulty,
        question_count: questionCount,
        selected_types: selectedTypes,
        school_name: schoolName.trim() || null,
        duration_minutes: durationMinutes ? Number(durationMinutes) : null,
        extra_instructions: extraInstructions.trim() || null,
        material_ids: selectedMaterialIds,
        show_curriculum_disclaimer: true,
        save_to_library: true,
      });

      setGeneratedDoc(result.document);
      setSavedNotice(
        result.saved
          ? 'Saved automatically to your library.'
          : 'Ready to print! (Connect Supabase in Vercel env to auto-save papers.)',
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong while generating.');
    } finally {
      setGenerating(false);
    }
  };

  if (generatedDoc) {
    return (
      <div className="space-y-4">
        {savedNotice && (
          <div className="no-print flex items-center gap-2 rounded-xl border border-emerald-200 bg-pastel-sage px-4 py-2.5 text-sm text-pastel-sage-ink">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{savedNotice}</span>
          </div>
        )}
        <PaperPreview document={generatedDoc} onStartNew={() => setGeneratedDoc(null)} />
      </div>
    );
  }

  return (
    <div className="max-w-3xl space-y-6">
      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center gap-2 mb-1">
            <Badge variant={isEarly ? 'peach' : 'sky'}>
              {isEarly ? 'Early Learning Mode' : 'Primary School Mode'}
            </Badge>
          </div>
          <CardTitle className="text-xl">Create a New Paper</CardTitle>
          <CardDescription>
            Fill in the details below and TeachMate AI will build a neat, age-appropriate{' '}
            {DOCUMENT_TYPE_LABELS[docType].toLowerCase()} with an answer key and marking scheme.
          </CardDescription>
        </CardHeader>

        <CardContent>
          <form onSubmit={handleGenerate} className="space-y-6">
            {error && (
              <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-pastel-butter/80 p-3.5 text-sm text-pastel-butter-ink">
                <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {/* Document Type */}
            <div className="space-y-2">
              <p className="text-sm font-medium text-foreground">What are you creating?</p>
              <div className="grid grid-cols-3 gap-2.5">
                {(['worksheet', 'exam_paper', 'quiz'] as DocumentType[]).map((type) => (
                  <button
                    key={type}
                    type="button"
                    onClick={() => setDocType(type)}
                    className={`rounded-xl border px-3 py-2.5 text-sm font-medium transition-colors ${
                      docType === type
                        ? 'border-transparent bg-pastel-sage text-pastel-sage-ink'
                        : 'border-border bg-background text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    {DOCUMENT_TYPE_LABELS[type]}
                  </button>
                ))}
              </div>
            </div>

            {/* Class & Subject */}
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label htmlFor="class-level" className="text-sm font-medium text-foreground">
                  Class Level
                </label>
                <select
                  id="class-level"
                  value={classLevel}
                  onChange={(e) => handleClassChange(e.target.value as ClassLevel)}
                  className="w-full rounded-xl border border-input bg-background px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                >
                  {CLASS_LEVELS.map((level) => (
                    <option key={level} value={level}>
                      {level}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="subject" className="text-sm font-medium text-foreground">
                  Subject
                </label>
                <input
                  id="subject"
                  list="subject-suggestions"
                  type="text"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  className="w-full rounded-xl border border-input bg-background px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                  placeholder="e.g., Mathematics"
                  required
                />
                <datalist id="subject-suggestions">
                  {subjectHints.map((hint) => (
                    <option key={hint} value={hint} />
                  ))}
                </datalist>
              </div>
            </div>

            {/* Topic */}
            <div className="space-y-1.5">
              <label htmlFor="topic" className="text-sm font-medium text-foreground">
                Topic / Chapter Name
              </label>
              <input
                id="topic"
                type="text"
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                className="w-full rounded-xl border border-input bg-background px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                placeholder={
                  isEarly
                    ? 'e.g., Letters A to E, Fruits & Colours, Counting 1 to 10'
                    : 'e.g., Addition & Subtraction, Nouns, Plants Around Us'
                }
                required
              />
            </div>

            {/* Language, Difficulty, Count */}
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="space-y-1.5">
                <label htmlFor="language" className="text-sm font-medium text-foreground">
                  Language
                </label>
                <select
                  id="language"
                  value={language}
                  onChange={(e) => setLanguage(e.target.value as ContentLanguage)}
                  className="w-full rounded-xl border border-input bg-background px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                >
                  {(Object.keys(LANGUAGE_LABELS) as ContentLanguage[]).map((lang) => (
                    <option key={lang} value={lang}>
                      {LANGUAGE_LABELS[lang]}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="difficulty" className="text-sm font-medium text-foreground">
                  Difficulty
                </label>
                <select
                  id="difficulty"
                  value={difficulty}
                  onChange={(e) => setDifficulty(e.target.value as Difficulty)}
                  className="w-full rounded-xl border border-input bg-background px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                >
                  <option value="easy">Easy</option>
                  <option value="medium">Medium</option>
                  <option value="hard">Hard</option>
                  <option value="mixed">Mixed</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="question-count" className="text-sm font-medium text-foreground">
                  Total Questions
                </label>
                <input
                  id="question-count"
                  type="number"
                  min={1}
                  max={40}
                  value={questionCount}
                  onChange={(e) => setQuestionCount(Math.max(1, Math.min(40, Number(e.target.value) || 1)))}
                  className="w-full rounded-xl border border-input bg-background px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                />
              </div>
            </div>

            {/* Question / Activity Types */}
            <div className="space-y-2">
              <p className="text-sm font-medium text-foreground">
                {isEarly ? 'Early-Learning Activities' : 'Question Types'}{' '}
                <span className="text-xs font-normal text-muted-foreground">(optional — leave blank for balanced mix)</span>
              </p>
              <div className="flex flex-wrap gap-2">
                {availableTypes.map(({ type, label }) => {
                  const active = selectedTypes.includes(type);
                  return (
                    <button
                      key={type}
                      type="button"
                      onClick={() => toggleType(type)}
                      className={`rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
                        active
                          ? 'border-transparent bg-pastel-sky text-pastel-sky-ink'
                          : 'border-border bg-background text-muted-foreground hover:text-foreground'
                      }`}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Optional Paper Header & Notes */}
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label htmlFor="school-name" className="text-sm font-medium text-foreground">
                  School Name <span className="text-xs font-normal text-muted-foreground">(optional)</span>
                </label>
                <input
                  id="school-name"
                  type="text"
                  value={schoolName}
                  onChange={(e) => setSchoolName(e.target.value)}
                  className="w-full rounded-xl border border-input bg-background px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                  placeholder="Shown at top of paper"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="duration" className="text-sm font-medium text-foreground">
                  Time Allowed (mins) <span className="text-xs font-normal text-muted-foreground">(optional)</span>
                </label>
                <input
                  id="duration"
                  type="number"
                  min={5}
                  max={180}
                  value={durationMinutes}
                  onChange={(e) => setDurationMinutes(e.target.value)}
                  className="w-full rounded-xl border border-input bg-background px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                  placeholder="e.g., 45"
                />
              </div>
            </div>

            {readyMaterials.length > 0 && (
              <div className="space-y-2">
                <p className="text-sm font-medium text-foreground">
                  Use Study Material{' '}
                  <span className="text-xs font-normal text-muted-foreground">(optional)</span>
                </p>
                <div className="flex flex-wrap gap-2">
                  {readyMaterials.map((mat) => {
                    const active = selectedMaterialIds.includes(mat.id);
                    return (
                      <button
                        key={mat.id}
                        type="button"
                        onClick={() =>
                          setSelectedMaterialIds((prev) =>
                            prev.includes(mat.id)
                              ? prev.filter((id) => id !== mat.id)
                              : [...prev, mat.id],
                          )
                        }
                        className={`rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
                          active
                            ? 'border-transparent bg-pastel-sage text-pastel-sage-ink'
                            : 'border-border bg-background text-muted-foreground hover:text-foreground'
                        }`}
                      >
                        {mat.title}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="space-y-1.5">
              <label htmlFor="notes" className="text-sm font-medium text-foreground">
                Extra Instructions <span className="text-xs font-normal text-muted-foreground">(optional)</span>
              </label>
              <textarea
                id="notes"
                rows={2}
                value={extraInstructions}
                onChange={(e) => setExtraInstructions(e.target.value)}
                className="w-full rounded-xl border border-input bg-background px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                placeholder="e.g., Keep numbers below 20, include one story word problem"
              />
            </div>

            <div className="pt-2">
              <Button type="submit" size="lg" disabled={generating} className="w-full sm:w-auto">
                {generating ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Generating…
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4" />
                    Generate {DOCUMENT_TYPE_LABELS[docType]}
                  </>
                )}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
