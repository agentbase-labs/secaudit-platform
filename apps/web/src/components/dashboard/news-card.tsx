'use client';

import { Newspaper, ExternalLink } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

const NEWS = [
  {
    tag: 'OWASP',
    title: 'OWASP Top 10 — 2026 update preview',
    desc: 'Server-side request forgery rises; new category for AI/LLM attacks.',
    href: 'https://owasp.org/Top10/',
  },
  {
    tag: 'CVE',
    title: 'Recent critical CVEs in popular frameworks',
    desc: 'Patches for Next.js, Spring Boot, and Django released this month.',
    href: 'https://www.cve.org/',
  },
  {
    tag: 'Tip',
    title: 'Rotate API keys quarterly',
    desc: 'Even unrelated breaches become your problem when keys leak.',
    href: 'https://secaudit.xyz/blog',
  },
];

export function NewsCard() {
  return (
    <Card>
      <CardHeader className="flex-row items-center gap-2 space-y-0">
        <Newspaper className="text-muted-foreground h-4 w-4" />
        <CardTitle className="text-base">Tips &amp; news</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {NEWS.map((n) => (
          <a
            key={n.title}
            href={n.href}
            target="_blank"
            rel="noopener noreferrer"
            className="hover:bg-muted/50 -mx-2 block rounded-md px-2 py-2 transition"
          >
            <div className="text-muted-foreground mb-1 flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider">
              {n.tag}
              <ExternalLink className="h-3 w-3" />
            </div>
            <div className="text-sm font-medium leading-snug">{n.title}</div>
            <div className="text-muted-foreground mt-0.5 text-xs leading-snug">
              {n.desc}
            </div>
          </a>
        ))}
      </CardContent>
    </Card>
  );
}
