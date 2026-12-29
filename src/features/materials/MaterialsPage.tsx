import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import { AlertCircle, BookOpen, CheckCircle2, FileText, Trash2, Upload } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { api, ApiError, type StudyMaterialSummary } from '@/lib/apiClient';
import { CLASS_LEVELS, LANGUAGE_LABELS } from '@/lib/constants';
import type { ClassLevel, ContentLanguage } from '@/types/document';

const MAX_BYTES = 10 * 1024 * 1024;

export function MaterialsPage() {
  const [materials, setMaterials] = useState<StudyMaterialSummary[]>([]);
  const [title, setTitle] = useState('');
  const [classLevel, setClassLevel] = useState<ClassLevel | ''>('');
  const [subject, setSubject] = useState('');
  const [language, setLanguage] = useState<ContentLanguage>('en');
  const [notesText, setNotesText] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const loadMaterials = async () => {
    setLoading(true);
    setError(null);
    try {
      const { materials: data } = await api.listMaterials();
      setMaterials(data);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'Unable to load study materials. Configure Supabase to upload and save notes.',
      );
      setMaterials([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadMaterials();
  }, []);

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] ?? null;
    setError(null);
    if (!file) {
      setSelectedFile(null);
      return;
    }

    if (file.size > MAX_BYTES) {
      setError('File is larger than 10 MB. Please choose a smaller file.');
      e.target.value = '';
      return;
    }

    const validTypes = ['text/plain', 'text/markdown', 'application/pdf'];
    const isMd = file.name.toLowerCase().endsWith('.md');
    const isTxt = file.name.toLowerCase().endsWith('.txt');
    const isPdf = file.name.toLowerCase().endsWith('.pdf');
    if (!validTypes.includes(file.type) && !isMd && !isTxt && !isPdf) {
      setError('Only .txt, .md, and .pdf files are supported.');
      e.target.value = '';
      return;
    }

    setSelectedFile(file);
    if (!title.trim()) {
      setTitle(file.name.replace(/\.[^/.]+$/, ''));
    }

    if (isTxt || isMd) {
      const content = await file.text();
      setNotesText(content.slice(0, 60000));
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError('Please give this study material a title.');
      return;
    }
    if (!selectedFile && !notesText.trim()) {
      setError('Please upload a file or paste your lesson notes.');
      return;
    }

    setSubmitting(true);
    setError(null);
    setNotice(null);

    try {
      const isPdf = selectedFile?.name.toLowerCase().endsWith('.pdf') ?? false;
      const isMd = selectedFile?.name.toLowerCase().endsWith('.md') ?? false;

      const { material, uploadUrl } = await api.createMaterial({
        title: title.trim(),
        class_level: classLevel || null,
        subject: subject.trim() || null,
        language,
        file_name: selectedFile?.name ?? 'notes.txt',
        mime_type: isPdf ? 'application/pdf' : isMd ? 'text/markdown' : 'text/plain',
        file_size_bytes: selectedFile?.size ?? new Blob([notesText]).size,
        extracted_text: isPdf ? null : notesText.trim(),
        request_signed_upload: Boolean(selectedFile && isPdf),
      });

      if (selectedFile && isPdf && uploadUrl) {
        const uploadRes = await fetch(uploadUrl, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/pdf' },
          body: selectedFile,
        });
        if (!uploadRes.ok) {
          throw new Error('Material record created, but PDF upload failed.');
        }
      }

      setMaterials((prev) => [material, ...prev]);
      setTitle('');
      setSubject('');
      setNotesText('');
      setSelectedFile(null);
      setNotice(
        isPdf
          ? 'PDF uploaded to private storage. Paste key chapter text anytime to use it immediately in AI generation.'
          : 'Study material saved and ready to use inside Create Paper!',
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save study material.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string, name: string) => {
    if (!window.confirm(`Delete "${name}"?`)) return;
    try {
      await api.deleteMaterial(id);
      setMaterials((prev) => prev.filter((m) => m.id !== id));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete material.');
    }
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <Card>
        <CardHeader>
          <CardTitle className="text-xl">Add Study Material</CardTitle>
          <CardDescription>
            Paste lesson notes or upload a `.txt`, `.md`, or `.pdf` file (max 10 MB). Ready notes
            can be selected inside <strong>Create Paper</strong>.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-pastel-butter/80 p-3.5 text-sm text-pastel-butter-ink">
                <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
                <span>{error}</span>
              </div>
            )}
            {notice && (
              <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-pastel-sage p-3.5 text-sm text-pastel-sage-ink">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>{notice}</span>
              </div>
            )}

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label htmlFor="mat-title" className="text-sm font-medium text-foreground">
                  Title
                </label>
                <input
                  id="mat-title"
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g., Chapter 3 — Plants Around Us"
                  className="w-full rounded-xl border border-input bg-background px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="mat-subject" className="text-sm font-medium text-foreground">
                  Subject <span className="text-xs font-normal text-muted-foreground">(optional)</span>
                </label>
                <input
                  id="mat-subject"
                  type="text"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="e.g., EVS"
                  className="w-full rounded-xl border border-input bg-background px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label htmlFor="mat-class" className="text-sm font-medium text-foreground">
                  Class <span className="text-xs font-normal text-muted-foreground">(optional)</span>
                </label>
                <select
                  id="mat-class"
                  value={classLevel}
                  onChange={(e) => setClassLevel(e.target.value as ClassLevel | '')}
                  className="w-full rounded-xl border border-input bg-background px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                >
                  <option value="">Any Class</option>
                  {CLASS_LEVELS.map((level) => (
                    <option key={level} value={level}>
                      {level}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="mat-lang" className="text-sm font-medium text-foreground">
                  Language
                </label>
                <select
                  id="mat-lang"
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
            </div>

            <div className="space-y-1.5">
              <label htmlFor="mat-file" className="text-sm font-medium text-foreground">
                Upload File <span className="text-xs font-normal text-muted-foreground">(.txt, .md, or .pdf)</span>
              </label>
              <input
                id="mat-file"
                type="file"
                accept=".txt,.md,.pdf,text/plain,text/markdown,application/pdf"
                onChange={handleFileChange}
                className="block w-full text-sm text-muted-foreground file:mr-3 file:rounded-xl file:border-0 file:bg-pastel-sky file:px-3.5 file:py-2 file:text-xs file:font-semibold file:text-pastel-sky-ink hover:file:opacity-90"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="mat-notes" className="text-sm font-medium text-foreground">
                Chapter Notes / Reference Text
              </label>
              <textarea
                id="mat-notes"
                rows={4}
                value={notesText}
                onChange={(e) => setNotesText(e.target.value)}
                placeholder="Paste key facts, vocabulary, or chapter text here…"
                className="w-full rounded-xl border border-input bg-background px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
              />
            </div>

            <Button type="submit" disabled={submitting}>
              <Upload className="h-4 w-4" />
              {submitting ? 'Saving…' : 'Save Material'}
            </Button>
          </form>
        </CardContent>
      </Card>

      <div className="space-y-3">
        <h3 className="font-display text-base font-semibold text-foreground">Your Materials</h3>
        {loading ? (
          <Card>
            <CardContent className="p-6 text-center text-sm text-muted-foreground">
              Loading study materials…
            </CardContent>
          </Card>
        ) : materials.length === 0 ? (
          <Card>
            <CardContent className="p-8 text-center space-y-2">
              <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-2xl bg-pastel-sage text-pastel-sage-ink">
                <BookOpen className="h-5 w-5" />
              </div>
              <p className="text-sm font-medium text-foreground">No study materials saved yet</p>
              <p className="text-xs text-muted-foreground">
                Add your lesson notes above to ground AI-generated worksheets in what you taught.
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-3 md:grid-cols-2">
            {materials.map((m) => (
              <Card key={m.id}>
                <CardContent className="p-4 flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3 min-w-0">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-pastel-sky text-pastel-sky-ink">
                      <FileText className="h-4 w-4" />
                    </div>
                    <div className="min-w-0 space-y-1">
                      <p className="text-sm font-semibold text-foreground truncate">{m.title}</p>
                      <div className="flex flex-wrap gap-1.5">
                        {m.class_level && <Badge variant="muted">{m.class_level}</Badge>}
                        {m.subject && <Badge variant="sky">{m.subject}</Badge>}
                        <Badge variant={m.extraction_status === 'ready' ? 'default' : 'butter'}>
                          {m.extraction_status === 'ready' ? 'Ready for AI' : 'PDF stored'}
                        </Badge>
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    aria-label={`Delete ${m.title}`}
                    onClick={() => handleDelete(m.id, m.title)}
                    className="rounded-lg p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
