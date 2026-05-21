'use client';

import Link from 'next/link';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Activity } from 'lucide-react';
import { RequestStatus } from '@cs-platform/shared';
import type { RequestSummary } from '@cs-platform/shared';

const STATUS_COLOR: Record<string, string> = {
  [RequestStatus.SUBMITTED]: 'bg-sky-500',
  [RequestStatus.IN_REVIEW]: 'bg-sky-500',
  [RequestStatus.TESTING_IN_PROGRESS]: 'bg-amber-500',
  [RequestStatus.RUNNING]: 'bg-amber-500',
  [RequestStatus.QUEUED]: 'bg-muted-foreground',
  [RequestStatus.GENERATING]: 'bg-amber-500',
  [RequestStatus.REPORT_READY]: 'bg-violet-500',
  [RequestStatus.COMPLETED]: 'bg-emerald-500',
  [RequestStatus.FAILED]: 'bg-destructive',
};

function timeAgo(iso: string): string {
  const ms = Date.now() - new Date(iso).getTime();
  const s = Math.floor(ms / 1000);
  if (s < 60) return `${s}s ago`;
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  const d = Math.floor(h / 24);
  if (d < 30) return `${d}d ago`;
  return new Date(iso).toLocaleDateString();
}

export function ActivityTimeline({ items }: { items: RequestSummary[] }) {
  const sorted = [...items]
    .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
    .slice(0, 8);

  return (
    <Card>
      <CardHeader className="flex-row items-center gap-2 space-y-0">
        <Activity className="text-muted-foreground h-4 w-4" />
        <CardTitle className="text-base">Recent activity</CardTitle>
      </CardHeader>
      <CardContent>
        {sorted.length === 0 ? (
          <p className="text-muted-foreground py-4 text-center text-sm">
            No activity yet.
          </p>
        ) : (
          <ol className="relative space-y-4 border-l pl-5">
            {sorted.map((r) => {
              const dot = STATUS_COLOR[r.status] ?? 'bg-muted-foreground';
              const label = r.status.replace(/_/g, ' ');
              return (
                <li key={`${r.id}-${r.updatedAt}`} className="relative">
                  <span
                    className={`absolute -left-[26px] top-1.5 h-2.5 w-2.5 rounded-full ring-4 ring-background ${dot}`}
                  />
                  <Link
                    href={`/dashboard/requests/${r.id}`}
                    className="hover:text-primary block text-sm"
                  >
                    <div className="flex items-baseline justify-between gap-3">
                      <span className="truncate">
                        <span className="capitalize">{r.assetType.replace(/_/g, ' ')}</span>{' '}
                        <span className="text-muted-foreground">moved to</span>{' '}
                        <span className="font-medium capitalize">{label}</span>
                      </span>
                      <span className="text-muted-foreground flex-shrink-0 text-xs">
                        {timeAgo(r.updatedAt)}
                      </span>
                    </div>
                  </Link>
                </li>
              );
            })}
          </ol>
        )}
      </CardContent>
    </Card>
  );
}
