'use client';

import Link from 'next/link';
import { Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { useMyRequests } from '@/lib/hooks/use-requests';
import { useMe } from '@/lib/hooks/use-me';
import { RequestStatus } from '@cs-platform/shared';

import { PendingUpgradeBanner } from '@/components/plans/pending-upgrade-banner';
import { getPlanBySlug } from '@/lib/plans';
import type { PlanSlug } from '@cs-platform/shared';
import { WelcomeHero } from '@/components/dashboard/welcome-hero';
import { HowItWorks } from '@/components/dashboard/how-it-works';
import { AssetTypeTiles } from '@/components/dashboard/asset-type-tiles';
import { WhatsInReport } from '@/components/dashboard/whats-in-report';
import { ResourcesCard } from '@/components/dashboard/resources-card';
import { StatsRow } from '@/components/dashboard/stats-row';
import { ActiveRequestsPanel } from '@/components/dashboard/active-requests-panel';
import { ReportsGrid } from '@/components/dashboard/reports-grid';
import { ActivityTimeline } from '@/components/dashboard/activity-timeline';
import { PostureCard } from '@/components/dashboard/posture-card';
import { QuickActions } from '@/components/dashboard/quick-actions';
import { NewsCard } from '@/components/dashboard/news-card';

export default function DashboardPage() {
  const { data, isLoading, error } = useMyRequests();
  const { data: me } = useMe();
  const items = data?.items ?? [];

  const stats = {
    total: data?.total ?? 0,
    inProgress: items.filter(
      (i) =>
        i.status === RequestStatus.SUBMITTED ||
        i.status === RequestStatus.IN_REVIEW ||
        i.status === RequestStatus.TESTING_IN_PROGRESS ||
        i.status === RequestStatus.RUNNING ||
        i.status === RequestStatus.QUEUED ||
        i.status === RequestStatus.GENERATING,
    ).length,
    completed: items.filter((i) => i.status === RequestStatus.COMPLETED).length,
    reportsAvailable: items.filter((i) => i.hasReport).length,
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="bg-muted h-32 animate-pulse rounded-xl" />
        <div className="grid gap-4 md:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="bg-muted h-24 animate-pulse rounded-lg" />
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <Card>
        <CardContent className="py-10 text-center">
          <p className="text-destructive font-medium">Failed to load dashboard</p>
          <p className="text-muted-foreground mt-1 text-sm">
            {(error as Error).message}
          </p>
        </CardContent>
      </Card>
    );
  }

  const displayName = me?.fullName?.split(' ')[0];
  const isEmpty = stats.total === 0;

  // The backend `/auth/me` payload may eventually carry subscription
  // metadata. Until then, read it defensively so this never throws.
  const subscription = (me as unknown as {
    subscription?: {
      status?: string;
      pendingPlan?: PlanSlug;
      requestedPlan?: PlanSlug;
      requestedAt?: string;
    };
  } | undefined)?.subscription;
  const isPendingUpgrade = subscription?.status === 'pending_upgrade';
  const pendingSlug = subscription?.pendingPlan ?? subscription?.requestedPlan;
  const pendingPlanName = pendingSlug ? getPlanBySlug(pendingSlug)?.name : undefined;
  const pendingRequestedAt = subscription?.requestedAt
    ? new Date(subscription.requestedAt)
    : undefined;
  const pendingBanner = isPendingUpgrade ? (
    <PendingUpgradeBanner
      targetPlan={pendingPlanName ?? 'a paid plan'}
      requestedAt={pendingRequestedAt}
      userId={me?.id}
    />
  ) : null;

  // ---- Empty state (zero requests) ----
  if (isEmpty) {
    return (
      <div className="space-y-8">
        {pendingBanner}
        <WelcomeHero name={displayName} />
        <HowItWorks />
        <AssetTypeTiles />
        <div className="grid gap-4 md:grid-cols-2">
          <WhatsInReport />
          <ResourcesCard />
        </div>
        {/* Reserved slot for future Usage / billing widget. */}
        {/* <UsageWidget /> */}
      </div>
    );
  }

  // ---- Active state ----
  return (
    <div className="space-y-6">
      {pendingBanner}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            {displayName ? `Welcome back, ${displayName}` : 'Dashboard'}
          </h1>
          <p className="text-muted-foreground text-sm">
            Here&apos;s what&apos;s happening across your security tests.
          </p>
        </div>
        <Link href="/dashboard/requests/new">
          <Button className="gap-2">
            <Plus className="h-4 w-4" />
            New request
          </Button>
        </Link>
      </div>

      <StatsRow stats={stats} />

      <AssetTypeTiles compact />

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <ActiveRequestsPanel items={items} />
          <ReportsGrid items={items} />
          <ActivityTimeline items={items} />
        </div>
        <div className="space-y-6">
          <PostureCard items={items} />
          <QuickActions />
          {/* Reserved slot for future Usage / billing widget. */}
          {/* <UsageWidget /> */}
          <NewsCard />
        </div>
      </div>
    </div>
  );
}
