'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import type { ReactNode } from 'react';
import { useSession } from '@/lib/session-context';
import { logoutRequest } from '@/lib/auth';
import { Button } from '@/components/ui/button';
import { en } from '@/i18n/en';

export function AppShell({
  children,
  admin = false,
}: {
  children: ReactNode;
  admin?: boolean;
}) {
  const { user, setUser } = useSession();
  const router = useRouter();

  // Role-aware home: admins → /admin, signed-in clients → /dashboard,
  // anyone without a session → marketing root.
  const homeHref = user?.role === 'admin' ? '/admin' : user ? '/dashboard' : '/';

  async function onLogout() {
    await logoutRequest();
    setUser(null);
    router.push('/login');
  }

  return (
    <div className="flex min-h-screen flex-col">
      <header className="border-b">
        <div className="container flex h-14 items-center justify-between">
          <div className="flex items-center gap-6">
            <Link href={homeHref} className="font-semibold">
              {en.brand}
            </Link>
            <nav className="flex gap-4 text-sm">
              <Link href="/dashboard">{en.nav.dashboard}</Link>
              {user?.role !== 'admin' && (
                <Link href="/account/billing">{en.nav.billing}</Link>
              )}
              {user?.role === 'admin' && <Link href="/admin">{en.nav.admin}</Link>}
            </nav>
          </div>
          <div className="flex items-center gap-3">
            {user && (
              <span className="text-muted-foreground text-sm">
                {user.fullName} {admin && '(admin)'}
              </span>
            )}
            <Button variant="outline" size="sm" onClick={onLogout}>
              {en.nav.logout}
            </Button>
          </div>
        </div>
      </header>
      <main className="container flex-1 py-8">{children}</main>
    </div>
  );
}
