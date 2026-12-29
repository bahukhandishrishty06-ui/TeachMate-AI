import { useEffect, useState, type FormEvent } from 'react';
import { AlertCircle, CheckCircle2, Save } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { api, ApiError } from '@/lib/apiClient';
import { CLASS_LEVELS, LANGUAGE_LABELS } from '@/lib/constants';
import type { ClassLevel, ContentLanguage } from '@/types/document';

export function SettingsPage() {
  const [fullName, setFullName] = useState('Teacher');
  const [schoolName, setSchoolName] = useState('');
  const [defaultLanguage, setDefaultLanguage] = useState<ContentLanguage>('en');
  const [preferredClasses, setPreferredClasses] = useState<ClassLevel[]>([...CLASS_LEVELS]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    api
      .getSettings()
      .then(({ settings }) => {
        if (!active) return;
        setFullName(settings.full_name);
        setSchoolName(settings.school_name ?? '');
        setDefaultLanguage(settings.default_language);
        setPreferredClasses(settings.preferred_classes);
      })
      .catch((err) => {
        if (!active) return;
        setError(
          err instanceof ApiError
            ? err.message
            : 'Unable to load settings right now. Configure Supabase env vars to save preferences.',
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const toggleClass = (level: ClassLevel) => {
    setPreferredClasses((prev) =>
      prev.includes(level)
        ? prev.length > 1
          ? prev.filter((item) => item !== level)
          : prev
        : [...prev, level],
    );
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setSavedMsg(null);
    try {
      await api.updateSettings({
        full_name: fullName.trim() || 'Teacher',
        school_name: schoolName.trim() || null,
        default_language: defaultLanguage,
        preferred_classes: preferredClasses,
      });
      setSavedMsg('Settings saved successfully.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save settings.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-2xl space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="text-xl">Workspace Settings</CardTitle>
          <CardDescription>
            These defaults pre-fill your paper headers and generator options. No sign-in required.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <p className="text-sm text-muted-foreground py-6">Loading workspace settings…</p>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-5">
              {error && (
                <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-pastel-butter/80 p-3.5 text-sm text-pastel-butter-ink">
                  <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              {savedMsg && (
                <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-pastel-sage p-3.5 text-sm text-pastel-sage-ink">
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                  <span>{savedMsg}</span>
                </div>
              )}

              <div className="space-y-1.5">
                <label htmlFor="full-name" className="text-sm font-medium text-foreground">
                  Teacher Name
                </label>
                <input
                  id="full-name"
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full rounded-xl border border-input bg-background px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                  placeholder="e.g., Sunita Sharma"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="school-name" className="text-sm font-medium text-foreground">
                  School Name (shown on printed papers)
                </label>
                <input
                  id="school-name"
                  type="text"
                  value={schoolName}
                  onChange={(e) => setSchoolName(e.target.value)}
                  className="w-full rounded-xl border border-input bg-background px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                  placeholder="e.g., Sunrise Public School"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="default-language" className="text-sm font-medium text-foreground">
                  Default Language
                </label>
                <select
                  id="default-language"
                  value={defaultLanguage}
                  onChange={(e) => setDefaultLanguage(e.target.value as ContentLanguage)}
                  className="w-full rounded-xl border border-input bg-background px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                >
                  {(Object.keys(LANGUAGE_LABELS) as ContentLanguage[]).map((lang) => (
                    <option key={lang} value={lang}>
                      {LANGUAGE_LABELS[lang]}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-2">
                <p className="text-sm font-medium text-foreground">Classes You Teach</p>
                <div className="flex flex-wrap gap-2">
                  {CLASS_LEVELS.map((level) => {
                    const active = preferredClasses.includes(level);
                    return (
                      <button
                        key={level}
                        type="button"
                        onClick={() => toggleClass(level)}
                        className={`rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors ${
                          active
                            ? 'border-transparent bg-pastel-sage text-pastel-sage-ink'
                            : 'border-border bg-background text-muted-foreground hover:text-foreground'
                        }`}
                      >
                        {level}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="pt-2">
                <Button type="submit" disabled={saving}>
                  <Save className="h-4 w-4" />
                  {saving ? 'Saving…' : 'Save Settings'}
                </Button>
              </div>
            </form>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
