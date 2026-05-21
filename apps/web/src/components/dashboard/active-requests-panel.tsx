'use client';

import Link from 'next/link';
import { ChevronRight, Globe, Smartphone, Radar, Server } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { AssetType, RequestStatus } from '@cs-platform/shared';
import type { RequestSummary } from '@cs-platform/shared';

const STAGES: RequestStatus[] = [
  RequestStatus.SUBMITTED,
  RequestStatus.IN_REVIEW,
  RequestStatus.TESTING_IN_PROGRESS,
  RequestStatus.REPORT_READY,
  RequestStatus.COMPLETED,
];

const STAGE_LABELS: Record<string, string> = {
  [RequestStatus.SUBMITTED]: 'Submitted',
  [RequestStatus.IN_REVIEW]: 'In review',
  [RequestStatus.TESTING_IN_PROGRESS]: 'Testing',
  [RequestStatus.REPORT_READY]: 'Report ready',
  [RequestStatus.COMPLETED]: 'Completed',
};

function stageIndex(status: RequestStatus): number {
  // Map alt phase-2 statuses onto the linear pipeline.
  if (status === RequestStatus.QUEUED) return 0;
  if (status === RequestStatus.RUNNING || status === RequestStatus.GENERATING) return 2;
  if (status === RequestStatus.FAILED) return -1;
  const idx = STAGES.indexOf(status);
  return idx >= 0 ? idx : 0;
}

const ASSET_ICON: Record<AssetType, typeof Globe> = {
  [AssetType.WEBSITE]: Globe,
  [AssetType.MOBILE_APP]: Smartphone,
  [AssetType.ATTACK_SURFACE]: Radar,
  [AssetType.EXTERNAL_INFRA]: Server,
};

function RequestProgress({ status }: { status: RequestStatus }) {
  const idx = stageIndex(status);
  const failed = status === RequestStatus.FAILED;
  return (
    <div className="space-y-1.5">
      <div className="flex gap-1">
        {STAGES.map((_, i) => (
          <div
            key={i}
            className={`h-1.5 flex-1 rounded-full ${
              failed
                ? 'bg-destructive/40'
                : i <= idx
                  ? 'bg-primary'
                  : 'bg-muted'
            }`}
          />
        ))}
      </div>
      <div className="text-muted-foreground flex justify-between text-[10px]">
        <span>{failed ? 'Failed' : STAGE_LABELS[STAGES[Math.max(0, idx)]]}</span>
        <span>
          Stage {failed ? '—' : Math.max(0, idx) + 1}/{STAGES.length}
        </span>
      </div>
    </div>
  );
}

export function ActiveRequestsPanel({ items }: { items: RequestSummary[] }) {
  const active = items.filter(
    (i) =>
      i.status !== RequestStatus.COMPLETED && i.status !== RequestStatus.FAILED,
  );

  return (
    <Card>
      <CardHeader className="flex-row items-center justify-between space-y-0">
        <CardTitle className="text-base">Active requests ({active.length})</CardTitle>
        <Link
          href="/dashboard/requests"
          className="text-muted-foreground hover:text-primary text-xs"
        >
          View all
        </Link>
      </CardHeader>
      <CardContent>
        {active.length === 0 ? (
          <p className="text-muted-foreground py-6 text-center text-sm">
            No active tests right now. Time to submit another?
          </p>
        ) : (
          <ul className="space-y-3">
            {active.slice(0, 5).map((r) => {
              const Icon = ASSET_ICON[r.assetType] ?? Globe;
              return (
                <li key={r.id}>
                  <Link
                    href={`/dashboard/requests/${r.id}`}
                    className="hover:bg-muted/50 -mx-3 block rounded-lg p-3 transition"
                  >
                    <div className="mb-2 flex items-center justify-between gap-2">
                      <div className="flex min-w-0 items-center gap-2">
                        <Icon className="text-muted-foreground h-4 w-4 flex-shrink-0" />
                        <span className="truncate text-sm font-medium capitalize">
                          {r.assetType.replace(/_/g, ' ')}
                        </span>
                        <span className="text-muted-foreground flex-shrink-0 text-xs capitalize">
                          · {r.testingType.replace(/_/g, ' ')}
                        </span>
                      </div>
                      <div className="flex flex-shrink-0 items-center gap-1.5">
                        <Badge variant="secondary" className="capitalize">
                          {r.status.replace(/_/g, ' ')}
                        </Badge>
                        <ChevronRight className="text-muted-foreground h-4 w-4" />
                      </div>
                    </div>
                    <RequestProgress status={r.status} />
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
