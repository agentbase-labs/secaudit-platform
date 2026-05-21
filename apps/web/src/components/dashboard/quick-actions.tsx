'use client';

import Link from 'next/link';
import { Plus, MessageSquare, FileSearch, Zap } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

const ACTIONS = [
  {
    icon: Plus,
    label: 'New request',
    desc: 'Start a new security test',
    href: '/dashboard/requests/new',
    primary: true,
  },
  {
    icon: FileSearch,
    label: 'View all requests',
    desc: 'Browse history & filters',
    href: '/dashboard/requests',
  },
  {
    icon: MessageSquare,
    label: 'Contact admin',
    desc: 'Scope or methodology questions',
    href: '/contact',
  },
];

export function QuickActions() {
  return (
    <Card>
      <CardHeader className="flex-row items-center gap-2 space-y-0">
        <Zap className="text-primary h-4 w-4" />
        <CardTitle className="text-base">Quick actions</CardTitle>
      </CardHeader>
      <CardContent className="space-y-1">
        {ACTIONS.map((a) => (
          <Link key={a.label} href={a.href} className="block">
            <div
              className={`group -mx-2 flex items-center gap-3 rounded-md px-2 py-2.5 transition ${
                a.primary
                  ? 'hover:bg-primary/10'
                  : 'hover:bg-muted/60'
              }`}
            >
              <div
                className={`flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-md ${
                  a.primary
                    ? 'bg-primary text-primary-foreground'
                    : 'bg-muted text-foreground'
                }`}
              >
                <a.icon className="h-4 w-4" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-sm font-medium">{a.label}</div>
                <div className="text-muted-foreground truncate text-xs">{a.desc}</div>
              </div>
            </div>
          </Link>
        ))}
      </CardContent>
    </Card>
  );
}
