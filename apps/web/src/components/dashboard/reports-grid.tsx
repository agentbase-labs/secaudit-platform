'use client';

import Link from 'next/link';
import { FileText, Download } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import type { RequestSummary } from '@cs-platform/shared';

export function ReportsGrid({ items }: { items: RequestSummary[] }) {
  const withReports = items.filter((i) => i.hasReport).slice(0, 5);

  return (
    <Card>
      <CardHeader className="flex-row items-center justify-between space-y-0">
        <CardTitle className="text-base">Recent reports</CardTitle>
        <Link
          href="/dashboard/requests"
          className="text-muted-foreground hover:text-primary text-xs"
        >
          View all
        </Link>
      </CardHeader>
      <CardContent>
        {withReports.length === 0 ? (
          <div className="text-muted-foreground py-6 text-center text-sm">
            No reports yet. They&apos;ll appear here when ready.
          </div>
        ) : (
          <div className="grid gap-2 sm:grid-cols-2">
            {withReports.map((r) => (
              <Link
                key={r.id}
                href={`/dashboard/requests/${r.id}`}
                className="hover:border-primary/50 hover:bg-muted/40 group flex items-center gap-3 rounded-lg border p-3 transition"
              >
                <div className="bg-violet-500/10 text-violet-500 flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-md">
                  <FileText className="h-4 w-4" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-medium capitalize">
                    {r.assetType.replace(/_/g, ' ')} report
                  </div>
                  <div className="text-muted-foreground truncate text-xs">
                    {new Date(r.updatedAt).toLocaleDateString()}
                  </div>
                </div>
                <Download className="text-muted-foreground group-hover:text-primary h-4 w-4 flex-shrink-0 transition" />
              </Link>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
