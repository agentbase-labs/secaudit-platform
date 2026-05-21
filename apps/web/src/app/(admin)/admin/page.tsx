'use client';

import Link from 'next/link';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useAdminRequests } from '@/lib/hooks/use-admin-requests';
import { RequestStatus } from '@cs-platform/shared';

export default function AdminHome() {
  const { data: all } = useAdminRequests();
  const items = all?.items ?? [];

  const stats = {
    total: all?.total ?? 0,
    awaitingReview: items.filter((i) => i.status === RequestStatus.SUBMITTED).length,
    inProgress: items.filter(
      (i) =>
        i.status === RequestStatus.IN_REVIEW ||
        i.status === RequestStatus.TESTING_IN_PROGRESS ||
        i.status === RequestStatus.RUNNING,
    ).length,
    completed: items.filter((i) => i.status === RequestStatus.COMPLETED).length,
  };

  const queue = items
    .filter((i) => i.status === RequestStatus.SUBMITTED)
    .slice(0, 8);

  const recent = items.slice(0, 6);

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">Admin</h1>

      <div className="grid gap-4 md:grid-cols-4">
        <StatTile label="Total requests" value={stats.total} />
        <StatTile label="Awaiting review" value={stats.awaitingReview} accent="amber" />
        <StatTile label="In progress" value={stats.inProgress} accent="sky" />
        <StatTile label="Completed" value={stats.completed} accent="emerald" />
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Link href="/admin/requests">
          <Card className="hover:border-primary/50 transition">
            <CardHeader>
              <CardTitle>Requests</CardTitle>
            </CardHeader>
            <CardContent className="text-muted-foreground text-sm">
              Review client submissions, update status, upload reports.
            </CardContent>
          </Card>
        </Link>
        <Link href="/admin/plan-change-requests">
          <Card className="hover:border-primary/50 transition">
            <CardHeader>
              <CardTitle>Plan Requests</CardTitle>
            </CardHeader>
            <CardContent className="text-muted-foreground text-sm">
              Approve or reject self-serve plan upgrades.
            </CardContent>
          </Card>
        </Link>
        <Link href="/admin/users">
          <Card className="hover:border-primary/50 transition">
            <CardHeader>
              <CardTitle>Users</CardTitle>
            </CardHeader>
            <CardContent className="text-muted-foreground text-sm">
              Manage roles and disable accounts.
            </CardContent>
          </Card>
        </Link>
        <Link href="/admin/health">
          <Card className="hover:border-primary/50 transition">
            <CardHeader>
              <CardTitle>Health</CardTitle>
            </CardHeader>
            <CardContent className="text-muted-foreground text-sm">
              DB, R2, mail, queue.
            </CardContent>
          </Card>
        </Link>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">
              Pending review ({queue.length})
            </CardTitle>
          </CardHeader>
          <CardContent>
            {queue.length === 0 ? (
              <p className="text-muted-foreground text-sm">Nothing to review right now.</p>
            ) : (
              <ul className="divide-y">
                {queue.map((q) => (
                  <li key={q.id} className="py-2">
                    <Link
                      href={`/admin/requests/${q.id}`}
                      className="hover:text-primary flex items-center justify-between text-sm"
                    >
                      <span className="truncate">
                        <span className="font-medium">{q.user.email}</span>{' '}
                        <span className="text-muted-foreground">
                          · {q.assetType} / {q.testingType}
                        </span>
                      </span>
                      <span className="text-muted-foreground flex-shrink-0 text-xs">
                        {new Date(q.createdAt).toLocaleDateString()}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Recent activity</CardTitle>
          </CardHeader>
          <CardContent>
            {recent.length === 0 ? (
              <p className="text-muted-foreground text-sm">No recent requests.</p>
            ) : (
              <ul className="divide-y">
                {recent.map((r) => (
                  <li key={r.id} className="py-2">
                    <Link
                      href={`/admin/requests/${r.id}`}
                      className="hover:text-primary flex items-center justify-between text-sm"
                    >
                      <span className="truncate">
                        {r.assetType} <span className="text-muted-foreground">·</span>{' '}
                        {r.user.email}
                      </span>
                      <Badge variant="secondary" className="flex-shrink-0">
                        {r.status}
                      </Badge>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function StatTile({
  label,
  value,
  accent,
}: {
  label: string;
  value: number;
  accent?: 'amber' | 'sky' | 'emerald';
}) {
  const colorClass =
    accent === 'amber'
      ? 'text-amber-500'
      : accent === 'sky'
        ? 'text-sky-500'
        : accent === 'emerald'
          ? 'text-emerald-500'
          : '';
  return (
    <Card>
      <CardContent className="pt-4">
        <div className="text-muted-foreground text-xs uppercase tracking-wide">
          {label}
        </div>
        <div className={`mt-1 text-3xl font-bold ${colorClass}`}>{value}</div>
      </CardContent>
    </Card>
  );
}
