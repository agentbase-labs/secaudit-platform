'use client';

import { useEffect, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { useSession } from '@/lib/session-context';
import { AppShell } from '@/components/layout/AppShell';

export default function AdminGroupLayout({ children }: { children: ReactNode }) {
  const { isLoading, isAuthenticated, user } = useSession();
  const router = useRouter();

  useEffect(() => {
    if (isLoading) return;
    if (!isAuthenticated) {
      router.replace('/login');
      return;
    }
    if (user?.role !== 'admin') {
      router.replace('/dashboard');
    }
  }, [isLoading, isAuthenticated, user, router]);

  if (isLoading) {
    return <div className="container py-10 text-muted-foreground">Loading…</div>;
  }
  if (!isAuthenticated || !user) return null;
  if (user.role !== 'admin') return null;

  return <AppShell admin>{children}</AppShell>;
}
