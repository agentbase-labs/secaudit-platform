'use client';

import { useEffect, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { useSession } from '@/lib/session-context';
import { AppShell } from '@/components/layout/AppShell';

export default function AppGroupLayout({ children }: { children: ReactNode }) {
  const { isLoading, isAuthenticated, user } = useSession();
  const router = useRouter();

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.replace('/login');
    }
  }, [isLoading, isAuthenticated, router]);

  if (isLoading) {
    return <div className="container py-10 text-muted-foreground">Loading…</div>;
  }
  if (!isAuthenticated || !user) return null;

  return <AppShell>{children}</AppShell>;
}
