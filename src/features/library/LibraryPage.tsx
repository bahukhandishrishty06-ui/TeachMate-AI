import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, ArrowLeft, FileText, FolderOpen, Plus, Trash2 } from 'lucide-react';
import { PaperPreview } from '@/components/paper/PaperPreview';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { api, ApiError, type DocumentSummary } from '@/lib/apiClient';
import { CLASS_LEVELS, DOCUMENT_TYPE_LABELS, LANGUAGE_LABELS } from '@/lib/constants';
import { formatMarks } from '@/lib/utils';
import type { TeachingDocument } from '@/types/document';

export function LibraryPage() {
  const [documents, setDocuments] = useState<DocumentSummary[]>([]);
  const [activeDoc, setActiveDoc] = useState<TeachingDocument | null>(null);
  const [openingId, setOpeningId] = useState<string | null>(null);
  const [classFilter, setClassFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadDocuments = async (classLevel: string, docType: string) => {
    setLoading(true);
    setError(null);
    try {
      const { documents: items } = await api.listDocuments({
        class_level: classLevel || undefined,
        doc_type: docType || undefined,
      });
      setDocuments(items);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'Unable to load saved papers. Connect Supabase to view and store papers.',
      );
      setDocuments([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadDocuments(classFilter, typeFilter);
  }, [classFilter, typeFilter]);

  const handleDelete = async (id: string, title: string) => {
    if (!window.confirm(`Delete "${title}"? This cannot be undone.`)) return;
    try {
      await api.deleteDocument(id);
      setDocuments((prev) => prev.filter((d) => d.id !== id));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete document.');
    }
  };

  const handleOpen = async (id: string) => {
    setOpeningId(id);
    setError(null);
    try {
      const { document } = await api.getDocument(id);
      setActiveDoc(document);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to open document.');
    } finally {
      setOpeningId(null);
    }
  };

  if (activeDoc) {
    return (
      <div className="space-y-4">
        <div className="no-print">
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setActiveDoc(null);
              void loadDocuments(classFilter, typeFilter);
            }}
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Saved Papers
          </Button>
        </div>
        <PaperPreview document={activeDoc} onDocumentChange={setActiveDoc} />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-2">
          <select
            aria-label="Filter by class"
            value={classFilter}
            onChange={(e) => setClassFilter(e.target.value)}
            className="rounded-xl border border-input bg-card px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
          >
            <option value="">All Classes</option>
            {CLASS_LEVELS.map((level) => (
              <option key={level} value={level}>
                {level}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by type"
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="rounded-xl border border-input bg-card px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
          >
            <option value="">All Types</option>
            <option value="worksheet">Worksheets</option>
            <option value="exam_paper">Exam Papers</option>
            <option value="quiz">Quizzes</option>
          </select>
        </div>

        <Link to="/create">
          <Button>
            <Plus className="h-4 w-4" />
            Create New Paper
          </Button>
        </Link>
      </div>

      {error && (
        <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-pastel-butter/80 p-4 text-sm text-pastel-butter-ink">
          <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <Card>
          <CardContent className="p-8 text-center text-sm text-muted-foreground">
            Loading saved papers…
          </CardContent>
        </Card>
      ) : documents.length === 0 ? (
        <Card>
          <CardContent className="p-10 text-center space-y-3">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-pastel-lavender text-pastel-lavender-ink">
              <FolderOpen className="h-6 w-6" />
            </div>
            <h3 className="font-display text-lg font-semibold text-foreground">
              No saved papers yet
            </h3>
            <p className="text-sm text-muted-foreground max-w-md mx-auto">
              Once you create a worksheet, exam paper, or quiz, it will be saved here for editing,
              printing, and generating Sets A, B, and C.
            </p>
            <div className="pt-2">
              <Link to="/create">
                <Button variant="outline">Create Your First Paper</Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {documents.map((doc) => (
            <Card key={doc.id} className="hover:border-primary/25 transition-colors">
              <CardContent className="p-5 flex flex-col gap-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3 min-w-0">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-pastel-sky text-pastel-sky-ink">
                      <FileText className="h-5 w-5" />
                    </div>
                    <div className="min-w-0">
                      <p className="font-display font-semibold text-foreground truncate">
                        {doc.title}
                      </p>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        {doc.class_level} • {doc.subject}
                        {doc.set_label ? ` • Set ${doc.set_label}` : ''}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    aria-label={`Delete ${doc.title}`}
                    onClick={() => handleDelete(doc.id, doc.title)}
                    className="rounded-lg p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="default">{DOCUMENT_TYPE_LABELS[doc.doc_type]}</Badge>
                    <Badge variant="sky">{LANGUAGE_LABELS[doc.language]}</Badge>
                    <Badge variant="muted">{formatMarks(doc.total_marks)} marks</Badge>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={openingId === doc.id}
                    onClick={() => handleOpen(doc.id)}
                  >
                    {openingId === doc.id ? 'Opening…' : 'Open & Edit'}
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
