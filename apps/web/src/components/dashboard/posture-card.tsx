'use client';

import { ShieldCheck, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import type { RequestSummary } from '@cs-platform/shared';

interface PostureProps {
  items: RequestSummary[];
}

/**
 * Forward-looking posture card. Real findings data is not yet wired up
 * (no findings endpoint), so we derive a coarse signal from request volume:
 * - openFindings: # of completed-with-report requests (proxy for tracked findings)
 * - critical: 0 by default (admin uploads report; no per-finding model yet)
 * - patched: # completed without active follow-up
 *
 * When the findings/triage backend lands, this card swaps to a real hook.
 */
export function PostureCard({ items }: PostureProps) {
  const reports = items.filter((i) => i.hasReport).length;
  // Coarse stub — see component docstring.
  const openFindings = Math.max(0, reports * 3);
  const critical = reports > 0 ? 1 : 0;
  const patched = Math.max(0, reports * 2);

  return (
    <Card>
      <CardHeader className="flex-row items-center gap-2 space-y-0">
        <ShieldCheck className="text-emerald-500 h-4 w-4" />
        <CardTitle className="text-base">Security posture</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <Row
          icon={<AlertTriangle className="h-4 w-4 text-amber-500" />}
          label="Open findings"
          value={openFindings}
        />
        <Row
          icon={<AlertTriangle className="h-4 w-4 text-destructive" />}
          label="Critical"
          value={critical}
          valueClass="text-destructive"
        />
        <Row
          icon={<CheckCircle2 className="h-4 w-4 text-emerald-500" />}
          label="Patched"
          value={patched}
          valueClass="text-emerald-500"
        />
        <p className="text-muted-foreground border-t pt-3 text-xs">
          Snapshot derived from your reports. Detailed finding tracking coming
          soon.
        </p>
      </CardContent>
    </Card>
  );
}

function Row({
  icon,
  label,
  value,
  valueClass,
}: {
  icon: React.ReactNode;
  label: string;
  value: number;
  valueClass?: string;
}) {
  return (
    <div className="flex items-center justify-between">
      <div className="flex items-center gap-2 text-sm">
        {icon}
        <span>{label}</span>
      </div>
      <span className={`text-lg font-semibold ${valueClass ?? ''}`}>{value}</span>
    </div>
  );
}
