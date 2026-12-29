import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatMarks(marks: number): string {
  const rounded = Math.round(marks * 100) / 100;
  return Number.isInteger(rounded) ? `${rounded}` : `${rounded}`;
}
