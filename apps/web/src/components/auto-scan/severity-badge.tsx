'use client';

import { Badge } from '@/components/ui/badge';
import type { AutoScanSeverity } from '@cs-platform/shared';

export const SEVERITY_ORDER: AutoScanSeverity[] = ['critical', 'high', 'medium', 'low', 'info'];

const STYLES: Record<AutoScanSeverity, string> = {
  critical: 'bg-red-600 text-white border-red-700',
  high: 'bg-orange-500 text-white border-orange-600',
  medium: 'bg-yellow-500 text-yellow-950 border-yellow-600',
  low: 'bg-sky-500 text-white border-sky-600',
  info: 'bg-slate-500 text-white border-slate-600',
};

export function SeverityBadge({ severity }: { severity: AutoScanSeverity }) {
  return (
    <Badge className={`${STYLES[severity]} uppercase tracking-wide text-[10px]`}>
      {severity}
    </Badge>
  );
}

const GRADE_COLOR: Record<string, string> = {
  'A+': 'bg-emerald-600 text-white',
  A: 'bg-emerald-500 text-white',
  'A-': 'bg-emerald-400 text-white',
  B: 'bg-lime-500 text-lime-950',
  C: 'bg-yellow-500 text-yellow-950',
  D: 'bg-orange-500 text-white',
  E: 'bg-red-500 text-white',
  F: 'bg-red-600 text-white',
  T: 'bg-red-700 text-white',
  M: 'bg-red-700 text-white',
};

export function GradeBadge({ grade }: { grade: string | null | undefined }) {
  if (!grade) return <Badge variant="outline">N/A</Badge>;
  const color = GRADE_COLOR[grade] ?? 'bg-slate-400 text-white';
  return <Badge className={`${color} font-bold`}>{grade}</Badge>;
}
