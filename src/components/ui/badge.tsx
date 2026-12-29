import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const badgeVariants = cva(
  'inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium transition-colors',
  {
    variants: {
      variant: {
        default: 'bg-pastel-sage text-pastel-sage-ink',
        sky: 'bg-pastel-sky text-pastel-sky-ink',
        peach: 'bg-pastel-peach text-pastel-peach-ink',
        lavender: 'bg-pastel-lavender text-pastel-lavender-ink',
        butter: 'bg-pastel-butter text-pastel-butter-ink',
        muted: 'bg-muted text-muted-foreground',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  },
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}
