import { Link } from 'react-router-dom';
import { ArrowLeft, Construction } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';

interface PlaceholderPageProps {
  title: string;
  phase: string;
  description: string;
  plannedItems: string[];
}

export function PlaceholderPage({
  title,
  phase,
  description,
  plannedItems,
}: PlaceholderPageProps) {
  return (
    <Card className="max-w-2xl">
      <CardContent className="p-6 sm:p-8 space-y-5">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-pastel-butter text-pastel-butter-ink">
            <Construction className="h-5 w-5" />
          </div>
          <div>
            <Badge variant="butter">{phase}</Badge>
            <h2 className="mt-1 font-display text-xl font-bold text-foreground">{title}</h2>
          </div>
        </div>

        <p className="text-sm leading-relaxed text-muted-foreground">{description}</p>

        <div className="rounded-2xl bg-background border border-border/80 p-4 space-y-2">
          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            Scheduled for this milestone
          </p>
          <ul className="space-y-1.5 text-sm text-foreground/85 list-disc list-inside">
            {plannedItems.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </div>

        <Link to="/">
          <Button variant="outline" size="sm">
            <ArrowLeft className="h-4 w-4" />
            Back to Home
          </Button>
        </Link>
      </CardContent>
    </Card>
  );
}
