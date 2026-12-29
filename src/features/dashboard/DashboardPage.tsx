import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  ClipboardCheck,
  FileText,
  FolderOpen,
  HelpCircle,
  Languages,
  Library,
  Sparkles,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { CLASS_LEVELS } from '@/lib/constants';

const QUICK_CREATE = [
  {
    to: '/create?type=worksheet',
    title: 'Worksheet',
    description: 'Practice sheets, early-learning tracing, counting, and activities.',
    icon: FileText,
    tint: 'bg-pastel-sage text-pastel-sage-ink',
    badge: 'Nursery – Class 5',
  },
  {
    to: '/create?type=exam_paper',
    title: 'Exam Paper',
    description: 'Structured tests with sections, accurate marks, and Sets A, B, C.',
    icon: ClipboardCheck,
    tint: 'bg-pastel-sky text-pastel-sky-ink',
    badge: 'With Marking Scheme',
  },
  {
    to: '/create?type=quiz',
    title: 'Quick Quiz',
    description: 'Short MCQs, fill-in-the-blanks, and true/false checks with answer key.',
    icon: HelpCircle,
    tint: 'bg-pastel-peach text-pastel-peach-ink',
    badge: 'Fast Prep',
  },
] as const;

const WORKSPACE_SHORTCUTS = [
  {
    to: '/library',
    title: 'Saved Papers',
    description: 'Re-open, edit, duplicate, or print earlier worksheets and exams.',
    icon: FolderOpen,
    tint: 'bg-pastel-lavender text-pastel-lavender-ink',
  },
  {
    to: '/question-bank',
    title: 'Question Bank',
    description: 'Reuse favourite questions across classes and topics anytime.',
    icon: Library,
    tint: 'bg-pastel-butter text-pastel-butter-ink',
  },
  {
    to: '/materials',
    title: 'Study Materials',
    description: 'Upload PDFs or notes so generated papers follow your lessons.',
    icon: BookOpen,
    tint: 'bg-pastel-sage text-pastel-sage-ink',
  },
] as const;

export function DashboardPage() {
  return (
    <div className="space-y-8">
      {/* Welcome Banner */}
      <section className="rounded-3xl border border-border/80 bg-card p-6 sm:p-8 shadow-soft">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-2 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="default">Instant Start • No Sign-In</Badge>
              <Badge variant="sky" className="gap-1">
                <Languages className="h-3 w-3" />
                English • हिन्दी • Bilingual
              </Badge>
            </div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-foreground">
              Welcome to TeachMate AI
            </h2>
            <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">
              Create clean, age-appropriate worksheets, exam papers, quizzes, and answer keys for
              your students in minutes — ready to edit, print as PDF, or download as Word.
            </p>
          </div>
          <Link to="/create" className="shrink-0">
            <Button size="lg" className="w-full sm:w-auto">
              <Sparkles className="h-4 w-4" />
              Create New Paper
            </Button>
          </Link>
        </div>

        {/* Supported Classes Strip */}
        <div className="mt-6 pt-5 border-t border-border/70">
          <p className="text-xs font-medium text-muted-foreground mb-2.5">Supported Levels</p>
          <div className="flex flex-wrap gap-2">
            {CLASS_LEVELS.map((level) => (
              <Link
                key={level}
                to={`/create?class=${encodeURIComponent(level)}`}
                className="rounded-full border border-border bg-background px-3 py-1 text-xs font-medium text-foreground/85 hover:bg-pastel-sage hover:text-pastel-sage-ink hover:border-transparent transition-colors"
              >
                {level}
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Quick Create */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-display text-lg font-semibold text-foreground">
            What would you like to create?
          </h3>
        </div>
        <div className="grid gap-4 md:grid-cols-3">
          {QUICK_CREATE.map(({ to, title, description, icon: Icon, tint, badge }) => (
            <Link key={title} to={to} className="group block">
              <Card className="h-full transition-all duration-150 group-hover:-translate-y-0.5 group-hover:border-primary/30 group-hover:shadow-md">
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between gap-3">
                    <div
                      className={`flex h-11 w-11 items-center justify-center rounded-2xl ${tint}`}
                    >
                      <Icon className="h-5 w-5" />
                    </div>
                    <Badge variant="muted">{badge}</Badge>
                  </div>
                  <CardTitle className="mt-3 flex items-center justify-between">
                    <span>{title}</span>
                    <ArrowRight className="h-4 w-4 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-primary" />
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <CardDescription>{description}</CardDescription>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      </section>

      {/* Workspace Shortcuts */}
      <section className="space-y-4">
        <h3 className="font-display text-lg font-semibold text-foreground">Your Teaching Desk</h3>
        <div className="grid gap-4 md:grid-cols-3">
          {WORKSPACE_SHORTCUTS.map(({ to, title, description, icon: Icon, tint }) => (
            <Link key={title} to={to} className="group block">
              <Card className="h-full transition-colors group-hover:border-primary/25">
                <CardContent className="p-5 flex items-start gap-4">
                  <div
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${tint}`}
                  >
                    <Icon className="h-5 w-5" />
                  </div>
                  <div className="min-w-0 space-y-1">
                    <p className="font-display text-sm font-semibold text-foreground group-hover:text-primary transition-colors">
                      {title}
                    </p>
                    <p className="text-xs leading-relaxed text-muted-foreground">{description}</p>
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
