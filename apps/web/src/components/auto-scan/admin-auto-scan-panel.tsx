'use client';

import { useMemo, useState } from 'react';
import { toast } from 'sonner';
import type {
  AutoScanFinding,
  AutoScanSeverity,
  AutoScanSource,
} from '@cs-platform/shared';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  useAdminAutoScan,
  useDismissFinding,
  usePromoteFinding,
  useTriggerAutoScan,
} from '@/lib/hooks/use-auto-scan';
import { GradeBadge, SeverityBadge, SEVERITY_ORDER } from './severity-badge';

interface Props {
  requestId: string;
}

const SOURCE_LABEL: Record<AutoScanSource, string> = {
  http_fingerprint: 'HTTP',
  dns_recon: 'DNS',
  tls_cert: 'TLS Cert',
  crt_sh: 'crt.sh',
  mozilla_observatory: 'Mozilla',
  ssl_labs: 'SSL Labs',
  nuclei: 'Nuclei',
  nikto: 'Nikto',
};

export function AdminAutoScanPanel({ requestId }: Props) {
  const { data, isLoading, error, refetch } = useAdminAutoScan(requestId);
  const trigger = useTriggerAutoScan(requestId);
  const promote = usePromoteFinding(requestId);
  const dismiss = useDismissFinding(requestId);

  const [severityFilter, setSeverityFilter] = useState<AutoScanSeverity | 'all'>('all');
  const [sourceFilter, setSourceFilter] = useState<AutoScanSource | 'all'>('all');
  const [hideDismissed, setHideDismissed] = useState(true);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [historyOpen, setHistoryOpen] = useState(false);

  const findings = useMemo(() => {
    const all = data?.findings ?? [];
    return all
      .filter((f) => severityFilter === 'all' || f.severity === severityFilter)
      .filter((f) => sourceFilter === 'all' || f.source === sourceFilter)
      .filter((f) => !hideDismissed || !f.dismissed)
      .sort((a, b) => severityRank(a.severity) - severityRank(b.severity));
  }, [data, severityFilter, sourceFilter, hideDismissed]);

  if (isLoading) {
    return <p className="text-muted-foreground text-sm">Loading auto-recon…</p>;
  }
  if (error) {
    return <p className="text-destructive text-sm">{(error as Error).message}</p>;
  }
  if (!data) return null;

  const run = data.run;
  const counts = run?.findingCounts;
  const mozilla = run?.scores?.mozilla_observatory ?? null;
  const ssl = run?.scores?.ssl_labs ?? null;

  async function onRescan() {
    try {
      await trigger.mutateAsync();
      toast.success('Auto-scan started — refresh in a minute');
      void refetch();
    } catch (e) {
      toast.error((e as Error).message);
    }
  }

  async function onPromote(f: AutoScanFinding) {
    try {
      await promote.mutateAsync(f.id);
      toast.success('Promoted to report');
    } catch (e) {
      toast.error((e as Error).message);
    }
  }

  async function onDismiss(f: AutoScanFinding) {
    const reason = window.prompt('Reason for dismissing this finding?');
    if (!reason) return;
    try {
      await dismiss.mutateAsync({ findingId: f.id, reason });
      toast.success('Finding dismissed');
    } catch (e) {
      toast.error((e as Error).message);
    }
  }

  return (
    <div className="space-y-4">
      {/* Header / scores */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center justify-between text-base">
            <span>Auto-Recon</span>
            <Button size="sm" onClick={onRescan} disabled={trigger.isPending}>
              {trigger.isPending ? 'Starting…' : 'Rescan'}
            </Button>
          </CardTitle>
        </CardHeader>
        <CardContent>
          {!run ? (
            <p className="text-muted-foreground text-sm">
              No scan has run yet. Click <strong>Rescan</strong> to start.
            </p>
          ) : (
            <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
              <ScoreTile
                label="Mozilla"
                value={
                  mozilla ? (
                    <span className="flex items-center gap-2">
                      <GradeBadge grade={mozilla.grade} />
                      <span className="text-xs">{mozilla.score}/130</span>
                    </span>
                  ) : (
                    <Badge variant="outline">N/A</Badge>
                  )
                }
              />
              <ScoreTile
                label="SSL Labs"
                value={ssl ? <GradeBadge grade={ssl.grade} /> : <Badge variant="outline">N/A</Badge>}
              />
              <ScoreTile
                label="Findings"
                value={<span className="text-2xl font-bold">{totalFindings(counts)}</span>}
              />
              <ScoreTile
                label="Status"
                value={<Badge variant="secondary">{run.status}</Badge>}
              />
              <ScoreTile
                label="Last scan"
                value={
                  <span className="text-xs">
                    {run.completedAt
                      ? new Date(run.completedAt).toLocaleString()
                      : run.startedAt
                        ? `Running since ${new Date(run.startedAt).toLocaleTimeString()}`
                        : '—'}
                  </span>
                }
              />
            </div>
          )}

          {counts && (
            <div className="mt-4 flex flex-wrap gap-2">
              {SEVERITY_ORDER.map((sev) => (
                <button
                  key={sev}
                  onClick={() =>
                    setSeverityFilter(severityFilter === sev ? 'all' : sev)
                  }
                  className={`rounded-md border px-2.5 py-1 text-xs transition ${
                    severityFilter === sev ? 'ring-primary ring-2' : ''
                  }`}
                >
                  <span className="font-medium uppercase">{sev}</span>{' '}
                  <span className="text-muted-foreground">{counts[sev]}</span>
                </button>
              ))}
              <button
                onClick={() => setSeverityFilter('all')}
                className={`rounded-md border px-2.5 py-1 text-xs ${
                  severityFilter === 'all' ? 'ring-primary ring-2' : ''
                }`}
              >
                All
              </button>
            </div>
          )}

          {run?.tier1Status && (
            <div className="text-muted-foreground mt-3 text-[11px]">
              <span className="font-semibold">Sources: </span>
              {Object.entries({ ...(run.tier1Status ?? {}), ...(run.tier2Status ?? {}) }).map(
                ([source, status], i, arr) => (
                  <span key={source}>
                    {SOURCE_LABEL[source as AutoScanSource] ?? source}{' '}
                    <span className={status === 'ok' ? 'text-emerald-500' : 'text-rose-500'}>
                      ({status})
                    </span>
                    {i < arr.length - 1 ? ' · ' : ''}
                  </span>
                ),
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Findings table */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Findings ({findings.length})</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <select
              className="bg-background rounded-md border px-2 py-1 text-xs"
              value={sourceFilter}
              onChange={(e) => setSourceFilter(e.target.value as AutoScanSource | 'all')}
            >
              <option value="all">All sources</option>
              {Object.entries(SOURCE_LABEL).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
            <label className="text-muted-foreground flex items-center gap-1 text-xs">
              <input
                type="checkbox"
                checked={hideDismissed}
                onChange={(e) => setHideDismissed(e.target.checked)}
              />
              Hide dismissed
            </label>
          </div>

          {findings.length === 0 ? (
            <p className="text-muted-foreground py-6 text-center text-sm">
              No findings match the current filters.
            </p>
          ) : (
            <div className="space-y-2">
              {findings.map((f) => (
                <FindingRow
                  key={f.id}
                  finding={f}
                  expanded={expandedId === f.id}
                  onToggle={() => setExpandedId((cur) => (cur === f.id ? null : f.id))}
                  onPromote={() => onPromote(f)}
                  onDismiss={() => onDismiss(f)}
                />
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* History */}
      {data.history.length > 1 && (
        <Card>
          <CardHeader
            className="cursor-pointer"
            onClick={() => setHistoryOpen((v) => !v)}
          >
            <CardTitle className="text-base">
              Scan history ({data.history.length}) {historyOpen ? '▲' : '▼'}
            </CardTitle>
          </CardHeader>
          {historyOpen && (
            <CardContent>
              <ul className="text-xs space-y-1">
                {data.history.map((h) => (
                  <li key={h.id} className="flex justify-between border-b py-1">
                    <span>{new Date(h.createdAt).toLocaleString()}</span>
                    <span>
                      <Badge variant="outline">{h.status}</Badge>{' '}
                      {h.findingCounts ? `${totalFindings(h.findingCounts)} findings` : ''}
                    </span>
                  </li>
                ))}
              </ul>
            </CardContent>
          )}
        </Card>
      )}
    </div>
  );
}

function ScoreTile({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="bg-muted/40 rounded-md border p-2">
      <div className="text-muted-foreground text-[10px] uppercase">{label}</div>
      <div className="mt-1">{value}</div>
    </div>
  );
}

function FindingRow({
  finding,
  expanded,
  onToggle,
  onPromote,
  onDismiss,
}: {
  finding: AutoScanFinding;
  expanded: boolean;
  onToggle: () => void;
  onPromote: () => void;
  onDismiss: () => void;
}) {
  return (
    <div className={`rounded-md border ${finding.dismissed ? 'opacity-50' : ''}`}>
      <div
        className="hover:bg-muted/40 flex cursor-pointer items-center justify-between px-3 py-2"
        onClick={onToggle}
      >
        <div className="flex flex-1 items-center gap-3 truncate">
          <SeverityBadge severity={finding.severity} />
          <Badge variant="outline" className="text-[10px]">
            {SOURCE_LABEL[finding.source] ?? finding.source}
          </Badge>
          <span className="truncate text-sm">{finding.title}</span>
        </div>
        <div className="flex flex-shrink-0 items-center gap-1">
          {finding.promotedToReport && (
            <Badge className="bg-emerald-500 text-white">In report</Badge>
          )}
          {finding.dismissed && <Badge variant="outline">dismissed</Badge>}
          <span className="text-muted-foreground ml-2 text-xs">{expanded ? '▲' : '▼'}</span>
        </div>
      </div>
      {expanded && (
        <div className="space-y-2 border-t px-3 py-3">
          {finding.description && (
            <p className="text-sm">{finding.description}</p>
          )}
          {finding.remediation && (
            <div>
              <div className="text-muted-foreground text-xs font-semibold uppercase">
                Remediation
              </div>
              <p className="text-sm">{finding.remediation}</p>
            </div>
          )}
          {finding.referenceUrls.length > 0 && (
            <div>
              <div className="text-muted-foreground text-xs font-semibold uppercase">
                References
              </div>
              <ul className="text-xs">
                {finding.referenceUrls.map((u) => (
                  <li key={u}>
                    <a
                      href={u}
                      target="_blank"
                      rel="noreferrer"
                      className="text-primary underline"
                    >
                      {u}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          )}
          {finding.evidence && (
            <details>
              <summary className="text-xs cursor-pointer">Evidence</summary>
              <pre className="bg-muted mt-1 max-h-72 overflow-auto rounded p-2 text-[10px]">
                {JSON.stringify(finding.evidence, null, 2)}
              </pre>
            </details>
          )}
          {finding.dismissed && finding.dismissedReason && (
            <p className="text-muted-foreground text-xs">
              <strong>Dismissed:</strong> {finding.dismissedReason}
            </p>
          )}
          <div className="flex gap-2 pt-1">
            {!finding.promotedToReport && !finding.dismissed && (
              <Button size="sm" onClick={onPromote}>
                Promote to report
              </Button>
            )}
            {!finding.dismissed && (
              <Button size="sm" variant="outline" onClick={onDismiss}>
                Dismiss
              </Button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function severityRank(s: AutoScanSeverity): number {
  return SEVERITY_ORDER.indexOf(s);
}

function totalFindings(c: AutoScanFinding[] | { critical: number; high: number; medium: number; low: number; info: number } | null | undefined): number {
  if (!c) return 0;
  if (Array.isArray(c)) return c.length;
  return c.critical + c.high + c.medium + c.low + c.info;
}

// Hush unused-imports
void Input;
void Label;
