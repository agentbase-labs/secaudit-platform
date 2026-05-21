'use client';

import Link from 'next/link';
import { BookOpen, HelpCircle, Mail, ExternalLink } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

const LINKS = [
  {
    icon: BookOpen,
    title: 'Security blog',
    desc: 'Latest writeups and threat research.',
    href: 'https://secaudit.xyz/blog',
    external: true,
  },
  {
    icon: HelpCircle,
    title: 'FAQ',
    desc: 'Pricing, scope, turnaround time.',
    href: 'https://secaudit.xyz/faq',
    external: true,
  },
  {
    icon: Mail,
    title: 'Contact us',
    desc: 'Question about scope or methodology?',
    href: '/contact',
    external: false,
  },
];

export function ResourcesCard() {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Resources</CardTitle>
      </CardHeader>
      <CardContent className="space-y-1">
        {LINKS.map((l) => {
          const Inner = (
            <div className="hover:bg-muted/60 group -mx-2 flex items-start gap-3 rounded-md px-2 py-2.5 transition">
              <div className="bg-muted text-foreground flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-md">
                <l.icon className="h-4 w-4" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5 text-sm font-medium">
                  {l.title}
                  {l.external && (
                    <ExternalLink className="text-muted-foreground h-3 w-3" />
                  )}
                </div>
                <div className="text-muted-foreground truncate text-xs">{l.desc}</div>
              </div>
            </div>
          );
          return l.external ? (
            <a
              key={l.title}
              href={l.href}
              target="_blank"
              rel="noopener noreferrer"
              className="block"
            >
              {Inner}
            </a>
          ) : (
            <Link key={l.title} href={l.href} className="block">
              {Inner}
            </Link>
          );
        })}
      </CardContent>
    </Card>
  );
}
