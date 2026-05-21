'use client';

/**
 * Admin · Plan Change Requests
 *
 * Reviews pending self-serve plan upgrade requests. Spec: design/plans/03-plan-engineering.md §3.5–§3.7 + §7.2.
 * Backend endpoints already shipped:
 *   GET  /api/v1/admin/plan-change-requests?status=&page=&pageSize=
 *   POST /api/v1/admin/plan-change-requests/:id/approve
 *   POST /api/v1/admin/plan-change-requests/:id/reject  (body: { notes })  notes 5-1000 chars REQUIRED
 */

import { useCallback, useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import { useQueryClient } from '@tanstack/react-query';
import {
  ArrowRight,
  ChevronDown,
  ChevronRight,
  CreditCard,
  Download,
  Loader2,
} from 'lucide-react';
import {
  PlanChangeRequestStatus,
  type AdminPlanChangeRequest,
  type BillingCycle,
  type PlanSlug,
} from '@cs-platform/shared';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { getPlanBySlug } from '@/lib/plans';
import {
  approvePlanChangeRequest,
  listPlanChangeRequests,
  rejectPlanChangeRequest,
} from '@/lib/api/admin-plans';
import {
  useApprovePlanChangeRequest,
  usePlanChangeRequests,
  useRejectPlanChangeRequest,
} from '@/lib/hooks/use-plan-change-requests';

type StatusTab = PlanChangeRequestStatus | 'all';

const TABS: ReadonlyArray<{ key: StatusTab; label: string }> = [
  { key: PlanChangeRequestStatus.PENDING, label: 'Pending' },
  { key: PlanChangeRequestStatus.APPROVED, label: 'Approved' },
  { key: PlanChangeRequestStatus.REJECTED, label: 'Rejected' },
  { key: 'all', label: 'All' },
];

const PAGE_SIZE = 25;

function planName(slug: PlanSlug): string {
  return getPlanBySlug(slug)?.name ?? slug;
}

function billingCycleLabel(cycle: BillingCycle): string {
  return cycle === 'annual' ? 'annually' : 'monthly';
}

function relativeTime(iso: string): string {
  const then = new Date(iso).getTime();
  const now = Date.now();
  const diffSec = Math.round((now - then) / 1000);
  if (diffSec < 60) return `${diffSec}s ago`;
  const diffMin = Math.round(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.round(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.round(diffHr / 24);
  if (diffDay < 30) return `${diffDay}d ago`;
  return new Date(iso).toLocaleDateString();
}

function statusBadgeVariant(
  status: PlanChangeRequestStatus,
): 'default' | 'secondary' | 'destructive' | 'outline' {
  switch (status) {
    case PlanChangeRequestStatus.PENDING:
      return 'outline';
    case PlanChangeRequestStatus.APPROVED:
      return 'default';
    case PlanChangeRequestStatus.REJECTED:
      return 'destructive';
    default:
      return 'secondary';
  }
}

export default function AdminPlanChangeRequestsPage() {
  const [tab, setTab] = useState<StatusTab>(PlanChangeRequestStatus.PENDING);
  const [page, setPage] = useState(1);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [bulkAction, setBulkAction] = useState<'approve' | 'reject' | null>(null);
  const [exportOpen, setExportOpen] = useState(false);

  const params = useMemo(
    () => ({ status: tab, page, pageSize: PAGE_SIZE }),
    [tab, page],
  );
  const query = usePlanChangeRequests(params);

  // Clear selection when tab/page changes (selections shouldn't survive context shifts).
  useEffect(() => {
    setSelectedIds(new Set());
  }, [tab, page]);

  function changeTab(next: StatusTab) {
    setTab(next);
    setPage(1);
  }

  const isPendingTab = tab === PlanChangeRequestStatus.PENDING;
  const items = useMemo(() => query.data?.items ?? [], [query.data?.items]);
  const pendingItemsOnPage = useMemo(
    () => items.filter((i) => i.status === PlanChangeRequestStatus.PENDING),
    [items],
  );
  const allOnPageSelected =
    pendingItemsOnPage.length > 0 &&
    pendingItemsOnPage.every((i) => selectedIds.has(i.id));
  const someOnPageSelected =
    pendingItemsOnPage.some((i) => selectedIds.has(i.id)) && !allOnPageSelected;

  function toggleSelectAllOnPage() {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (allOnPageSelected) {
        for (const i of pendingItemsOnPage) next.delete(i.id);
      } else {
        for (const i of pendingItemsOnPage) next.add(i.id);
      }
      return next;
    });
  }

  function toggleOne(id: string) {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function clearSelection() {
    setSelectedIds(new Set());
  }

  // Snapshot of currently-selected pending items (across pages, but in practice scoped by
  // the session — selection is cleared on tab/page change above).
  const selectedItems = useMemo(
    () => items.filter((i) => selectedIds.has(i.id)),
    [items, selectedIds],
  );
  const selectedCount = selectedIds.size;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <CreditCard className="h-6 w-6 text-muted-foreground" />
          <h1 className="text-2xl font-semibold">Plan Change Requests</h1>
        </div>
        <Button
          size="sm"
          variant="outline"
          onClick={() => setExportOpen(true)}
          disabled={!query.data || query.data.total === 0}
        >
          <Download className="mr-1 h-4 w-4" />
          Export CSV
        </Button>
      </div>

      <div className="flex flex-wrap gap-2 border-b">
        {TABS.map((t) => {
          const active = t.key === tab;
          return (
            <button
              key={t.key}
              type="button"
              onClick={() => changeTab(t.key)}
              className={
                'border-b-2 px-3 py-2 text-sm font-medium transition -mb-px ' +
                (active
                  ? 'border-primary text-foreground'
                  : 'border-transparent text-muted-foreground hover:text-foreground')
              }
            >
              {t.label}
            </button>
          );
        })}
      </div>

      {query.isLoading && <SkeletonRows />}

      {query.error && (
        <Card className="border-destructive/50">
          <CardContent className="space-y-3 p-4">
            <div className="text-destructive text-sm font-medium">
              Failed to load plan change requests.
            </div>
            <div className="text-muted-foreground text-xs">
              {(query.error as Error).message}
            </div>
            <Button size="sm" variant="outline" onClick={() => void query.refetch()}>
              Retry
            </Button>
          </CardContent>
        </Card>
      )}

      {query.data && query.data.items.length === 0 && (
        <Card>
          <CardContent className="p-8 text-center text-muted-foreground text-sm">
            {tab === PlanChangeRequestStatus.PENDING
              ? 'No pending plan change requests.'
              : `No ${tab} plan change requests.`}
          </CardContent>
        </Card>
      )}

      {query.data && query.data.items.length > 0 && (
        <>
          {isPendingTab && (
            <div className="flex items-center gap-3 px-1 text-xs text-muted-foreground">
              <label className="flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  className="h-4 w-4 cursor-pointer rounded border-input"
                  checked={allOnPageSelected}
                  ref={(el) => {
                    if (el) el.indeterminate = someOnPageSelected;
                  }}
                  onChange={toggleSelectAllOnPage}
                  aria-label="Select all pending on this page"
                />
                <span>Select all on this page</span>
              </label>
              {selectedCount > 0 && (
                <button
                  type="button"
                  className="underline-offset-2 hover:underline"
                  onClick={clearSelection}
                >
                  Clear selection ({selectedCount})
                </button>
              )}
            </div>
          )}

          <div className="grid gap-3">
            {query.data.items.map((pcr) => (
              <PlanChangeRequestRow
                key={pcr.id}
                pcr={pcr}
                selectable={isPendingTab && pcr.status === PlanChangeRequestStatus.PENDING}
                selected={selectedIds.has(pcr.id)}
                onToggleSelect={() => toggleOne(pcr.id)}
              />
            ))}
          </div>

          <Pagination
            page={query.data.page}
            pageSize={query.data.pageSize}
            total={query.data.total}
            onChange={setPage}
            isFetching={query.isFetching}
          />
        </>
      )}

      {selectedCount > 0 && isPendingTab && (
        <div className="sticky bottom-0 left-0 right-0 z-30 -mx-4 mt-4 border-t bg-background/95 px-4 py-3 shadow-[0_-4px_12px_-8px_rgba(0,0,0,0.2)] backdrop-blur md:-mx-6 md:px-6">
          <div className="mx-auto flex max-w-screen-xl flex-wrap items-center justify-between gap-3">
            <div className="text-sm font-medium">
              {selectedCount} selected
            </div>
            <div className="flex flex-wrap gap-2">
              <Button size="sm" variant="ghost" onClick={clearSelection}>
                Cancel
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => setBulkAction('reject')}
              >
                Reject {selectedCount} selected
              </Button>
              <Button size="sm" onClick={() => setBulkAction('approve')}>
                Approve {selectedCount} selected
              </Button>
            </div>
          </div>
        </div>
      )}

      {bulkAction === 'approve' && (
        <BulkApproveDialog
          items={selectedItems}
          onClose={() => setBulkAction(null)}
          onDone={() => {
            setBulkAction(null);
            clearSelection();
          }}
        />
      )}

      {bulkAction === 'reject' && (
        <BulkRejectDialog
          items={selectedItems}
          onClose={() => setBulkAction(null)}
          onDone={() => {
            setBulkAction(null);
            clearSelection();
          }}
        />
      )}

      {exportOpen && (
        <ExportCsvDialog
          tab={tab}
          total={query.data?.total ?? 0}
          onClose={() => setExportOpen(false)}
        />
      )}
    </div>
  );
}

function SkeletonRows() {
  return (
    <div className="grid gap-3">
      {Array.from({ length: 4 }).map((_, i) => (
        <Card key={i} className="animate-pulse">
          <CardContent className="flex items-center justify-between p-4">
            <div className="space-y-2">
              <div className="h-4 w-48 rounded bg-muted" />
              <div className="h-3 w-32 rounded bg-muted" />
            </div>
            <div className="h-8 w-40 rounded bg-muted" />
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

function Pagination({
  page,
  pageSize,
  total,
  onChange,
  isFetching,
}: {
  page: number;
  pageSize: number;
  total: number;
  onChange: (next: number) => void;
  isFetching: boolean;
}) {
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const from = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const to = Math.min(page * pageSize, total);
  return (
    <div className="flex items-center justify-between text-sm text-muted-foreground">
      <div>
        {from}-{to} of {total}
        {isFetching && <span className="ml-2 italic">refreshing…</span>}
      </div>
      <div className="flex gap-2">
        <Button
          size="sm"
          variant="outline"
          disabled={page <= 1 || isFetching}
          onClick={() => onChange(page - 1)}
        >
          Previous
        </Button>
        <Button
          size="sm"
          variant="outline"
          disabled={page >= totalPages || isFetching}
          onClick={() => onChange(page + 1)}
        >
          Next
        </Button>
      </div>
    </div>
  );
}

function PlanChangeRequestRow({
  pcr,
  selectable,
  selected,
  onToggleSelect,
}: {
  pcr: AdminPlanChangeRequest;
  selectable?: boolean;
  selected?: boolean;
  onToggleSelect?: () => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const [confirmAction, setConfirmAction] = useState<'approve' | 'reject' | null>(null);

  const fromLabel = planName(pcr.fromPlanId);
  const toLabel = planName(pcr.toPlanId);
  const cycleLabel = billingCycleLabel(pcr.billingCycle);
  const isPending = pcr.status === PlanChangeRequestStatus.PENDING;
  const userDisplayName = pcr.user.fullName?.trim() || pcr.user.email;

  const currentSub = pcr.user.currentSubscription;

  return (
    <>
      <Card className={selected ? 'border-primary/60 ring-1 ring-primary/30' : undefined}>
        <CardContent className="p-4">
          <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
            {selectable && (
              <div className="flex items-start pt-1 md:pr-1">
                <input
                  type="checkbox"
                  className="h-4 w-4 cursor-pointer rounded border-input"
                  checked={!!selected}
                  onChange={onToggleSelect}
                  aria-label={`Select request for ${userDisplayName}`}
                />
              </div>
            )}
            <div className="min-w-0 flex-1 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-medium">{userDisplayName}</span>
                <span className="text-muted-foreground text-xs">{pcr.user.email}</span>
                {pcr.user.companyName && (
                  <span className="text-muted-foreground text-xs">
                    · {pcr.user.companyName}
                  </span>
                )}
                {currentSub && (
                  <Badge variant="secondary" className="text-[10px]">
                    Currently: {planName(currentSub.planId)}
                    {currentSub.billingCycle ? ` (${currentSub.billingCycle})` : ''}
                  </Badge>
                )}
              </div>

              <div className="text-muted-foreground flex flex-wrap items-center gap-2 text-sm">
                <span className="text-foreground font-medium">{fromLabel}</span>
                <ArrowRight className="h-4 w-4" />
                <span className="text-foreground font-medium">{toLabel}</span>
                <span>· billed {cycleLabel}</span>
              </div>

              <div className="text-muted-foreground flex flex-wrap items-center gap-2 text-xs">
                <span title={new Date(pcr.createdAt).toLocaleString()}>
                  Requested {relativeTime(pcr.createdAt)}
                </span>
                <Badge variant={statusBadgeVariant(pcr.status)} className="text-[10px]">
                  {pcr.status}
                </Badge>
                {pcr.processedAt && (
                  <span title={new Date(pcr.processedAt).toLocaleString()}>
                    · processed {relativeTime(pcr.processedAt)}
                  </span>
                )}
              </div>
            </div>

            <div className="flex flex-shrink-0 items-center gap-2">
              <Button
                size="sm"
                variant="ghost"
                onClick={() => setExpanded((v) => !v)}
                aria-expanded={expanded}
              >
                {expanded ? (
                  <ChevronDown className="h-4 w-4" />
                ) : (
                  <ChevronRight className="h-4 w-4" />
                )}
                <span className="ml-1">View</span>
              </Button>
              {isPending && (
                <>
                  <Button
                    size="sm"
                    variant="default"
                    onClick={() => setConfirmAction('approve')}
                  >
                    Approve
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setConfirmAction('reject')}
                  >
                    Reject
                  </Button>
                </>
              )}
            </div>
          </div>

          {expanded && (
            <div className="mt-4 rounded-md border bg-muted/40 p-3">
              <div className="text-muted-foreground mb-2 text-xs uppercase tracking-wide">
                Full record
              </div>
              <pre className="overflow-x-auto text-xs leading-relaxed">
                {JSON.stringify(
                  {
                    id: pcr.id,
                    createdAt: pcr.createdAt,
                    fromPlanId: pcr.fromPlanId,
                    toPlanId: pcr.toPlanId,
                    billingCycle: pcr.billingCycle,
                    status: pcr.status,
                    notes: pcr.notes,
                    processedAt: pcr.processedAt,
                    processedBy: pcr.processedBy,
                    user: pcr.user,
                  },
                  null,
                  2,
                )}
              </pre>
            </div>
          )}
        </CardContent>
      </Card>

      {confirmAction === 'approve' && (
        <ApproveDialog
          pcr={pcr}
          onClose={() => setConfirmAction(null)}
          fromLabel={fromLabel}
          toLabel={toLabel}
          cycleLabel={cycleLabel}
          userDisplayName={userDisplayName}
        />
      )}

      {confirmAction === 'reject' && (
        <RejectDialog
          pcr={pcr}
          onClose={() => setConfirmAction(null)}
          userDisplayName={userDisplayName}
        />
      )}
    </>
  );
}

function ModalShell({
  title,
  children,
  onClose,
}: {
  title: string;
  children: React.ReactNode;
  onClose: () => void;
}) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
      role="dialog"
      aria-modal="true"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-lg border bg-background p-5 shadow-lg"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 className="text-lg font-semibold">{title}</h2>
        <div className="mt-3">{children}</div>
      </div>
    </div>
  );
}

function ApproveDialog({
  pcr,
  fromLabel,
  toLabel,
  cycleLabel,
  userDisplayName,
  onClose,
}: {
  pcr: AdminPlanChangeRequest;
  fromLabel: string;
  toLabel: string;
  cycleLabel: string;
  userDisplayName: string;
  onClose: () => void;
}) {
  const approve = useApprovePlanChangeRequest();
  const [notes, setNotes] = useState('');

  const trimmedLength = notes.trim().length;
  const tooLong = trimmedLength > 1000;

  async function handleApprove() {
    if (tooLong) return;
    try {
      await approve.mutateAsync({
        id: pcr.id,
        notes: notes.trim() || undefined,
      });
      toast.success(`Approved — ${userDisplayName} is now on ${toLabel}.`);
      onClose();
    } catch (err) {
      toast.error((err as Error).message);
    }
  }

  return (
    <ModalShell title="Approve plan change?" onClose={onClose}>
      <p className="text-muted-foreground text-sm">
        Approve <span className="text-foreground font-medium">{userDisplayName}</span>
        &apos;s upgrade from <span className="text-foreground font-medium">{fromLabel}</span>{' '}
        to <span className="text-foreground font-medium">{toLabel}</span> (billed {cycleLabel})?
      </p>
      <p className="text-muted-foreground mt-2 text-xs">
        This applies the plan change immediately and emails the user.
      </p>

      <label className="mt-3 block text-sm font-medium" htmlFor="approve-notes">
        Notes <span className="text-muted-foreground text-xs font-normal">(optional)</span>
      </label>
      <textarea
        id="approve-notes"
        value={notes}
        onChange={(e) => setNotes(e.target.value)}
        rows={3}
        className="mt-1 w-full rounded-md border bg-background px-3 py-2 text-sm focus:border-primary focus:outline-none"
        placeholder="e.g. Approved after billing review."
        maxLength={1100}
      />
      <div className="mt-1 flex items-center justify-between text-xs">
        <span className={tooLong ? 'text-destructive' : 'text-muted-foreground'}>
          {tooLong
            ? 'Notes must be 1000 characters or fewer.'
            : 'Visible to admins only. Leave blank to skip.'}
        </span>
        <span className={tooLong ? 'text-destructive' : 'text-muted-foreground'}>
          {trimmedLength}/1000
        </span>
      </div>

      <div className="mt-4 flex justify-end gap-2">
        <Button variant="outline" onClick={onClose} disabled={approve.isPending}>
          Cancel
        </Button>
        <Button onClick={handleApprove} disabled={approve.isPending || tooLong}>
          {approve.isPending ? 'Approving…' : 'Approve'}
        </Button>
      </div>
    </ModalShell>
  );
}

function RejectDialog({
  pcr,
  userDisplayName,
  onClose,
}: {
  pcr: AdminPlanChangeRequest;
  userDisplayName: string;
  onClose: () => void;
}) {
  const reject = useRejectPlanChangeRequest();
  const [notes, setNotes] = useState('');
  const [touched, setTouched] = useState(false);

  const trimmedLength = notes.trim().length;
  const tooShort = trimmedLength < 5;
  const tooLong = trimmedLength > 1000;
  const invalid = tooShort || tooLong;

  let validationMessage: string | null = null;
  if (touched && tooShort) validationMessage = 'Please provide at least 5 characters.';
  else if (tooLong) validationMessage = 'Notes must be 1000 characters or fewer.';

  async function handleReject() {
    setTouched(true);
    if (invalid) return;
    try {
      await reject.mutateAsync({ id: pcr.id, notes: notes.trim() });
      toast.success('Rejected.');
      onClose();
    } catch (err) {
      toast.error((err as Error).message);
    }
  }

  return (
    <ModalShell title="Reject plan change request" onClose={onClose}>
      <p className="text-muted-foreground text-sm">
        Provide a note explaining why{' '}
        <span className="text-foreground font-medium">{userDisplayName}</span>&apos;s upgrade is
        being rejected. The user is emailed; keep it factual.
      </p>
      <label className="mt-3 block text-sm font-medium" htmlFor="reject-notes">
        Notes <span className="text-destructive">*</span>
      </label>
      <textarea
        id="reject-notes"
        value={notes}
        onChange={(e) => setNotes(e.target.value)}
        onBlur={() => setTouched(true)}
        rows={4}
        className="mt-1 w-full rounded-md border bg-background px-3 py-2 text-sm focus:border-primary focus:outline-none"
        placeholder="e.g. Failed KYC review — please contact support."
        maxLength={1100}
      />
      <div className="mt-1 flex items-center justify-between text-xs">
        <span className={validationMessage ? 'text-destructive' : 'text-muted-foreground'}>
          {validationMessage ?? 'Required, 5–1000 characters.'}
        </span>
        <span
          className={
            tooLong
              ? 'text-destructive'
              : trimmedLength >= 5
                ? 'text-muted-foreground'
                : 'text-muted-foreground'
          }
        >
          {trimmedLength}/1000
        </span>
      </div>
      <div className="mt-4 flex justify-end gap-2">
        <Button variant="outline" onClick={onClose} disabled={reject.isPending}>
          Cancel
        </Button>
        <Button
          variant="destructive"
          onClick={handleReject}
          disabled={reject.isPending || invalid}
        >
          {reject.isPending ? 'Rejecting…' : 'Reject'}
        </Button>
      </div>
    </ModalShell>
  );
}

/* ------------------------------------------------------------------ *
 * Bulk actions
 * ------------------------------------------------------------------ */

/**
 * Run an async task across `items` with a max concurrency. Each settled result is reported
 * back via `onProgress` so callers can update a counter; never throws — always returns
 * the per-item outcome list.
 */
async function runWithConcurrency<T>(
  items: ReadonlyArray<T>,
  concurrency: number,
  worker: (item: T) => Promise<void>,
  onProgress?: (done: number, ok: number, failed: number) => void,
): Promise<{ ok: T[]; failed: Array<{ item: T; error: Error }> }> {
  const ok: T[] = [];
  const failed: Array<{ item: T; error: Error }> = [];
  let cursor = 0;
  let okCount = 0;
  let failCount = 0;

  async function next(): Promise<void> {
    while (cursor < items.length) {
      const idx = cursor++;
      const item = items[idx]!;
      try {
        await worker(item);
        ok.push(item);
        okCount++;
      } catch (err) {
        failed.push({ item, error: err as Error });
        failCount++;
      } finally {
        onProgress?.(okCount + failCount, okCount, failCount);
      }
    }
  }

  const runners = Array.from(
    { length: Math.min(concurrency, Math.max(1, items.length)) },
    () => next(),
  );
  await Promise.all(runners);
  return { ok, failed };
}

function BulkApproveDialog({
  items,
  onClose,
  onDone,
}: {
  items: AdminPlanChangeRequest[];
  onClose: () => void;
  onDone: () => void;
}) {
  const qc = useQueryClient();
  const [notes, setNotes] = useState('');
  const [running, setRunning] = useState(false);
  const [progress, setProgress] = useState({ done: 0, ok: 0, failed: 0 });
  const [retryQueue, setRetryQueue] = useState<AdminPlanChangeRequest[] | null>(null);

  const trimmedLength = notes.trim().length;
  const tooLong = trimmedLength > 1000;
  const queue = retryQueue ?? items;

  const submit = useCallback(async () => {
    if (tooLong || queue.length === 0) return;
    setRunning(true);
    setProgress({ done: 0, ok: 0, failed: 0 });
    const trimmed = notes.trim() || undefined;
    const { failed } = await runWithConcurrency(
      queue,
      5,
      async (pcr) => {
        await approvePlanChangeRequest(pcr.id, trimmed);
      },
      (done, ok, failedCount) => setProgress({ done, ok, failed: failedCount }),
    );
    void qc.invalidateQueries({ queryKey: ['admin-plan-change-requests'] });
    setRunning(false);

    if (failed.length === 0) {
      toast.success(`Approved ${queue.length} request${queue.length === 1 ? '' : 's'}.`);
      onDone();
    } else {
      const okCount = queue.length - failed.length;
      toast.error(
        `Approved ${okCount} / ${queue.length} — ${failed.length} failed. You can retry the failed ones.`,
      );
      setRetryQueue(failed.map((f) => f.item));
    }
  }, [queue, notes, qc, tooLong, onDone]);

  return (
    <ModalShell
      title={
        retryQueue
          ? `Retry ${retryQueue.length} failed approval${retryQueue.length === 1 ? '' : 's'}?`
          : `Approve ${items.length} plan change${items.length === 1 ? '' : 's'}?`
      }
      onClose={running ? () => undefined : onClose}
    >
      <p className="text-muted-foreground text-sm">
        {retryQueue
          ? 'These previously failed. Notes (if any) will be re-applied.'
          : 'Each request will be approved in turn. The user is emailed for each.'}
      </p>

      <label className="mt-3 block text-sm font-medium" htmlFor="bulk-approve-notes">
        Notes <span className="text-muted-foreground text-xs font-normal">(optional, applied to all)</span>
      </label>
      <textarea
        id="bulk-approve-notes"
        value={notes}
        onChange={(e) => setNotes(e.target.value)}
        rows={3}
        disabled={running}
        className="mt-1 w-full rounded-md border bg-background px-3 py-2 text-sm focus:border-primary focus:outline-none disabled:opacity-60"
        placeholder="e.g. Bulk approval after monthly billing review."
        maxLength={1100}
      />
      <div className="mt-1 flex items-center justify-between text-xs">
        <span className={tooLong ? 'text-destructive' : 'text-muted-foreground'}>
          {tooLong
            ? 'Notes must be 1000 characters or fewer.'
            : 'Leave blank to skip notes.'}
        </span>
        <span className={tooLong ? 'text-destructive' : 'text-muted-foreground'}>
          {trimmedLength}/1000
        </span>
      </div>

      {running && (
        <div className="mt-3 rounded-md border bg-muted/40 p-3 text-xs">
          <div className="flex items-center gap-2">
            <Loader2 className="h-3 w-3 animate-spin" />
            <span>
              Processing {progress.done} / {queue.length}
              {progress.failed > 0 && (
                <span className="text-destructive"> · {progress.failed} failed</span>
              )}
            </span>
          </div>
        </div>
      )}

      <div className="mt-4 flex justify-end gap-2">
        <Button variant="outline" onClick={onClose} disabled={running}>
          {retryQueue ? 'Close' : 'Cancel'}
        </Button>
        <Button onClick={submit} disabled={running || tooLong}>
          {running
            ? 'Approving…'
            : retryQueue
              ? `Retry ${retryQueue.length}`
              : `Approve ${queue.length}`}
        </Button>
      </div>
    </ModalShell>
  );
}

function BulkRejectDialog({
  items,
  onClose,
  onDone,
}: {
  items: AdminPlanChangeRequest[];
  onClose: () => void;
  onDone: () => void;
}) {
  const qc = useQueryClient();
  const [notes, setNotes] = useState('');
  const [touched, setTouched] = useState(false);
  const [running, setRunning] = useState(false);
  const [progress, setProgress] = useState({ done: 0, ok: 0, failed: 0 });
  const [retryQueue, setRetryQueue] = useState<AdminPlanChangeRequest[] | null>(null);

  const trimmedLength = notes.trim().length;
  const tooShort = trimmedLength < 5;
  const tooLong = trimmedLength > 1000;
  const invalid = tooShort || tooLong;
  const queue = retryQueue ?? items;

  let validationMessage: string | null = null;
  if (touched && tooShort) validationMessage = 'Please provide at least 5 characters.';
  else if (tooLong) validationMessage = 'Notes must be 1000 characters or fewer.';

  const submit = useCallback(async () => {
    setTouched(true);
    if (invalid || queue.length === 0) return;
    setRunning(true);
    setProgress({ done: 0, ok: 0, failed: 0 });
    const trimmed = notes.trim();
    const { failed } = await runWithConcurrency(
      queue,
      5,
      async (pcr) => {
        await rejectPlanChangeRequest(pcr.id, trimmed);
      },
      (done, ok, failedCount) => setProgress({ done, ok, failed: failedCount }),
    );
    void qc.invalidateQueries({ queryKey: ['admin-plan-change-requests'] });
    setRunning(false);

    if (failed.length === 0) {
      toast.success(`Rejected ${queue.length} request${queue.length === 1 ? '' : 's'}.`);
      onDone();
    } else {
      const okCount = queue.length - failed.length;
      toast.error(
        `Rejected ${okCount} / ${queue.length} — ${failed.length} failed. You can retry the failed ones.`,
      );
      setRetryQueue(failed.map((f) => f.item));
    }
  }, [queue, notes, qc, invalid, onDone]);

  return (
    <ModalShell
      title={
        retryQueue
          ? `Retry ${retryQueue.length} failed rejection${retryQueue.length === 1 ? '' : 's'}?`
          : `Reject ${items.length} plan change request${items.length === 1 ? '' : 's'}?`
      }
      onClose={running ? () => undefined : onClose}
    >
      <p className="text-muted-foreground text-sm">
        Provide a note explaining the rejection. The same note is applied to all selected
        requests and emailed to each user.
      </p>
      <label className="mt-3 block text-sm font-medium" htmlFor="bulk-reject-notes">
        Notes <span className="text-destructive">*</span>
      </label>
      <textarea
        id="bulk-reject-notes"
        value={notes}
        onChange={(e) => setNotes(e.target.value)}
        onBlur={() => setTouched(true)}
        rows={4}
        disabled={running}
        className="mt-1 w-full rounded-md border bg-background px-3 py-2 text-sm focus:border-primary focus:outline-none disabled:opacity-60"
        placeholder="e.g. Failed KYC review — please contact support."
        maxLength={1100}
      />
      <div className="mt-1 flex items-center justify-between text-xs">
        <span className={validationMessage ? 'text-destructive' : 'text-muted-foreground'}>
          {validationMessage ?? 'Required, 5–1000 characters.'}
        </span>
        <span className={tooLong ? 'text-destructive' : 'text-muted-foreground'}>
          {trimmedLength}/1000
        </span>
      </div>

      {running && (
        <div className="mt-3 rounded-md border bg-muted/40 p-3 text-xs">
          <div className="flex items-center gap-2">
            <Loader2 className="h-3 w-3 animate-spin" />
            <span>
              Processing {progress.done} / {queue.length}
              {progress.failed > 0 && (
                <span className="text-destructive"> · {progress.failed} failed</span>
              )}
            </span>
          </div>
        </div>
      )}

      <div className="mt-4 flex justify-end gap-2">
        <Button variant="outline" onClick={onClose} disabled={running}>
          {retryQueue ? 'Close' : 'Cancel'}
        </Button>
        <Button
          variant="destructive"
          onClick={submit}
          disabled={running || invalid}
        >
          {running
            ? 'Rejecting…'
            : retryQueue
              ? `Retry ${retryQueue.length}`
              : `Reject ${queue.length}`}
        </Button>
      </div>
    </ModalShell>
  );
}

/* ------------------------------------------------------------------ *
 * CSV export
 * ------------------------------------------------------------------ */

const CSV_PAGE_SIZE = 100;
const CSV_CONFIRM_THRESHOLD = 500;

const CSV_COLUMNS = [
  'id',
  'userEmail',
  'currentPlan',
  'requestedPlan',
  'billingCycle',
  'status',
  'createdAt',
  'decidedAt',
  'decidedBy',
  'notes',
] as const;

function csvEscape(value: unknown): string {
  if (value === null || value === undefined) return '';
  const str = String(value);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function toCsvRow(pcr: AdminPlanChangeRequest): string {
  const fields = [
    pcr.id,
    pcr.user.email,
    pcr.fromPlanId,
    pcr.toPlanId,
    pcr.billingCycle,
    pcr.status,
    pcr.createdAt,
    pcr.processedAt ?? '',
    pcr.processedBy ?? '',
    pcr.notes ?? '',
  ];
  return fields.map(csvEscape).join(',');
}

function downloadCsv(filename: string, rows: AdminPlanChangeRequest[]): void {
  const lines = [CSV_COLUMNS.join(','), ...rows.map(toCsvRow)];
  const blob = new Blob([lines.join('\n') + '\n'], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function ExportCsvDialog({
  tab,
  total,
  onClose,
}: {
  tab: StatusTab;
  total: number;
  onClose: () => void;
}) {
  const [stage, setStage] = useState<'confirm' | 'fetching' | 'error'>(
    total > CSV_CONFIRM_THRESHOLD ? 'confirm' : 'fetching',
  );
  const [progress, setProgress] = useState(0);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const start = useCallback(async () => {
    setStage('fetching');
    setProgress(0);
    try {
      const all: AdminPlanChangeRequest[] = [];
      let page = 1;
      // eslint-disable-next-line no-constant-condition
      while (true) {
        const result = await listPlanChangeRequests({
          status: tab,
          page,
          pageSize: CSV_PAGE_SIZE,
        });
        all.push(...result.items);
        setProgress(all.length);
        const totalPages = Math.max(1, Math.ceil(result.total / result.pageSize));
        if (page >= totalPages || result.items.length === 0) break;
        page++;
      }
      const stamp = new Date().toISOString().replace(/[:.]/g, '-');
      downloadCsv(`plan-change-requests-${tab}-${stamp}.csv`, all);
      toast.success(`Exported ${all.length} request${all.length === 1 ? '' : 's'}.`);
      onClose();
    } catch (err) {
      setErrorMessage((err as Error).message);
      setStage('error');
    }
  }, [tab, onClose]);

  // Auto-start when no confirmation is required.
  useEffect(() => {
    if (stage === 'fetching' && progress === 0 && !errorMessage) {
      void start();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <ModalShell title="Export CSV" onClose={stage === 'fetching' ? () => undefined : onClose}>
      {stage === 'confirm' && (
        <>
          <p className="text-muted-foreground text-sm">
            This will export <span className="text-foreground font-medium">{total}</span> {tab === 'all' ? '' : `${tab} `}
            request{total === 1 ? '' : 's'} matching the current view. Continue?
          </p>
          <div className="mt-4 flex justify-end gap-2">
            <Button variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button onClick={() => void start()}>Export {total}</Button>
          </div>
        </>
      )}

      {stage === 'fetching' && (
        <div className="flex items-center gap-2 text-sm">
          <Loader2 className="h-4 w-4 animate-spin" />
          <span>Fetching {progress} / {total}…</span>
        </div>
      )}

      {stage === 'error' && (
        <>
          <p className="text-destructive text-sm">
            Export failed: {errorMessage ?? 'Unknown error.'}
          </p>
          <div className="mt-4 flex justify-end gap-2">
            <Button variant="outline" onClick={onClose}>
              Close
            </Button>
            <Button onClick={() => void start()}>Retry</Button>
          </div>
        </>
      )}
    </ModalShell>
  );
}
