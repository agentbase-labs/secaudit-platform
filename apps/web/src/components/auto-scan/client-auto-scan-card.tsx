'use client';

import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useClientAutoScanSummary } from '@/lib/hooks/use-auto-scan';
import { GradeBadge } from './severity-badge';

interface Props {
  requestId: string;
}

/**
 * Client-facing trust signal. Shows ONLY:
 *  - status (running / complete)
 *  - Mozilla & SSL Labs grade (no numeric scores)
 *  - severity bucket counts (no titles, no evidence)
 *
 * The full report comes later from the manual pentester.
 */
export function ClientAutoScanCard({ requestId }: Props) {
  const { data, isLoading } = useClientAutoScanSummary(requestId);

  if (isLoading || !data || data.status === 'not_started') return null;

  const counts = data.findingCounts;
  const total = data.totalFindings;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Initial recon</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {data.status === 'running' || data.status === 'pending' ? (
          <p className="text-sm">
            <Badge variant="secondary" className="mr-2">
              In progress
            </Badge>
            We&apos;re running an automated initial recon on your asset. This usually takes 2–5
            minutes — we&apos;ll keep this card updated.
          </p>
        ) : (
          <p className="text-sm">
            We&apos;ve completed our automated initial recon. A pentester is reviewing the findings
            now and will deliver the full report shortly.
          </p>
        )}

        <div className="grid gap-3 sm:grid-cols-3">
          <ScoreTile label="Mozilla Observatory">
            <GradeBadge grade={data.scores.mozillaGrade} />
          </ScoreTile>
          <ScoreTile label="SSL Labs">
            <GradeBadge grade={data.scores.sslLabsGrade} />
          </ScoreTile>
          <ScoreTile label="Initial findings">
            <span className="text-2xl font-bold">{total}</span>
          </ScoreTile>
        </div>

        {counts && total > 0 && (
          <div className="text-muted-foreground text-xs">
            <span className="font-semibold">By severity:</span>{' '}
            {counts.critical > 0 && (
              <Badge className="mr-1 bg-red-600 text-white">
                {counts.critical} critical
              </Badge>
            )}
            {counts.high > 0 && (
              <Badge className="mr-1 bg-orange-500 text-white">{counts.high} high</Badge>
            )}
            {counts.medium > 0 && (
              <Badge className="mr-1 bg-yellow-500 text-yellow-950">
                {counts.medium} medium
              </Badge>
            )}
            {counts.low > 0 && (
              <Badge className="mr-1 bg-sky-500 text-white">{counts.low} low</Badge>
            )}
            {counts.info > 0 && (
              <Badge className="mr-1 bg-slate-500 text-white">{counts.info} info</Badge>
            )}
          </div>
        )}

        <p className="text-muted-foreground text-xs">
          Detailed findings, evidence, and remediations will be in your final encrypted PDF
          report. This card is a status preview only.
        </p>
      </CardContent>
    </Card>
  );
}

function ScoreTile({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="bg-muted/40 rounded-md border p-3">
      <div className="text-muted-foreground text-[10px] uppercase">{label}</div>
      <div className="mt-1">{children}</div>
    </div>
  );
}
