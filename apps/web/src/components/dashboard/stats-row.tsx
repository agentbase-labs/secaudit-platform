'use client';

import { LayoutDashboard, Activity, CheckCircle2, FileText } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';

interface Stats {
  total: number;
  inProgress: number;
  completed: number;
  reportsAvailable: number;
}

export function StatsRow({ stats }: { stats: Stats }) {
  const tiles = [
    {
      label: 'Total requests',
      value: stats.total,
      icon: LayoutDashboard,
      accent: 'text-foreground bg-muted',
    },
    {
      label: 'In progress',
      value: stats.inProgress,
      icon: Activity,
      accent: 'text-sky-500 bg-sky-500/10',
      valueColor: 'text-sky-500',
    },
    {
      label: 'Completed',
      value: stats.completed,
      icon: CheckCircle2,
      accent: 'text-emerald-500 bg-emerald-500/10',
      valueColor: 'text-emerald-500',
    },
    {
      label: 'Reports ready',
      value: stats.reportsAvailable,
      icon: FileText,
      accent: 'text-violet-500 bg-violet-500/10',
      valueColor: 'text-violet-500',
    },
  ];

  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
      {tiles.map((t) => (
        <Card key={t.label}>
          <CardContent className="pt-5">
            <div className="flex items-start justify-between">
              <div>
                <div className="text-muted-foreground text-xs font-medium uppercase tracking-wide">
                  {t.label}
                </div>
                <div className={`mt-2 text-3xl font-bold ${t.valueColor ?? ''}`}>
                  {t.value}
                </div>
              </div>
              <div
                className={`flex h-9 w-9 items-center justify-center rounded-lg ${t.accent}`}
              >
                <t.icon className="h-4 w-4" />
              </div>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
