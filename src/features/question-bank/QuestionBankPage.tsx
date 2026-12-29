import { useEffect, useState } from 'react';
import { AlertCircle, Library, Trash2 } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { api, ApiError, type QuestionBankItem } from '@/lib/apiClient';
import { CLASS_LEVELS, LANGUAGE_LABELS } from '@/lib/constants';
import { formatMarks } from '@/lib/utils';

export function QuestionBankPage() {
  const [items, setItems] = useState<QuestionBankItem[]>([]);
  const [classFilter, setClassFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    api
      .listQuestionBank({ class_level: classFilter || undefined })
      .then(({ items: data }) => {
        if (active) setItems(data);
      })
      .catch((err) => {
        if (!active) return;
        setError(
          err instanceof ApiError
            ? err.message
            : 'Unable to load Question Bank. Configure Supabase to save and browse questions.',
        );
        setItems([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [classFilter]);

  const handleDelete = async (id: string) => {
    if (!window.confirm('Remove this question from your Question Bank?')) return;
    try {
      await api.deleteQuestionBankItem(id);
      setItems((prev) => prev.filter((item) => item.id !== id));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete question.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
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
        <p className="text-xs text-muted-foreground">
          {items.length} saved {items.length === 1 ? 'question' : 'questions'}
        </p>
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
            Loading Question Bank…
          </CardContent>
        </Card>
      ) : items.length === 0 ? (
        <Card>
          <CardContent className="p-10 text-center space-y-3">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-pastel-butter text-pastel-butter-ink">
              <Library className="h-6 w-6" />
            </div>
            <h3 className="font-display text-lg font-semibold text-foreground">
              Your Question Bank is empty
            </h3>
            <p className="text-sm text-muted-foreground max-w-md mx-auto">
              Generate any paper and click <strong>Save to Bank</strong> under a question to keep it
              here for future worksheets and exams.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {items.map((item) => (
            <Card key={item.id}>
              <CardContent className="p-5 flex items-start justify-between gap-4">
                <div className="space-y-2 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="default">{item.class_level}</Badge>
                    <Badge variant="sky">{item.subject}</Badge>
                    <Badge variant="muted">{LANGUAGE_LABELS[item.language]}</Badge>
                    <Badge variant="peach">{formatMarks(item.default_marks)} marks</Badge>
                  </div>
                  <p className="text-sm text-foreground leading-relaxed">{item.prompt_en}</p>
                  {item.prompt_hi && item.prompt_hi !== item.prompt_en && (
                    <p className="text-sm font-devanagari text-foreground/80">{item.prompt_hi}</p>
                  )}
                  {item.answer_en && (
                    <p className="text-xs text-muted-foreground">
                      <span className="font-medium text-pastel-sage-ink">Answer: </span>
                      {item.answer_en}
                    </p>
                  )}
                </div>

                <button
                  type="button"
                  aria-label="Delete question"
                  onClick={() => handleDelete(item.id)}
                  className="rounded-lg p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground shrink-0"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
