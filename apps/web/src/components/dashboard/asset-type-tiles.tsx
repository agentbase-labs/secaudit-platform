'use client';

import Link from 'next/link';
import { Globe, Smartphone, Radar, Server, ArrowUpRight } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { AssetType } from '@cs-platform/shared';

const TILES: Array<{
  type: AssetType;
  title: string;
  desc: string;
  icon: typeof Globe;
  accent: string;
}> = [
  {
    type: AssetType.WEBSITE,
    title: 'Website',
    desc: 'Web app, marketing site, or admin portal.',
    icon: Globe,
    accent: 'text-sky-500 bg-sky-500/10',
  },
  {
    type: AssetType.MOBILE_APP,
    title: 'Mobile app',
    desc: 'iOS or Android binary review and runtime testing.',
    icon: Smartphone,
    accent: 'text-violet-500 bg-violet-500/10',
  },
  {
    type: AssetType.ATTACK_SURFACE,
    title: 'Attack surface',
    desc: 'External recon — domains, subdomains, exposure.',
    icon: Radar,
    accent: 'text-amber-500 bg-amber-500/10',
  },
  {
    type: AssetType.EXTERNAL_INFRA,
    title: 'External infra',
    desc: 'IP ranges, cloud assets, public services.',
    icon: Server,
    accent: 'text-emerald-500 bg-emerald-500/10',
  },
];

export function AssetTypeTiles({ compact = false }: { compact?: boolean }) {
  return (
    <div>
      {!compact && (
        <h2 className="mb-4 text-lg font-semibold">Start a new test</h2>
      )}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {TILES.map((t) => (
          <Link
            key={t.type}
            href={`/dashboard/requests/new?type=${t.type}`}
            className="group"
          >
            <Card className="hover:border-primary/50 hover:shadow-md transition h-full">
              <CardContent className="space-y-3 pt-5">
                <div className="flex items-start justify-between">
                  <div
                    className={`flex h-10 w-10 items-center justify-center rounded-lg ${t.accent}`}
                  >
                    <t.icon className="h-5 w-5" />
                  </div>
                  <ArrowUpRight className="text-muted-foreground group-hover:text-primary h-4 w-4 transition" />
                </div>
                <div>
                  <div className="font-semibold">{t.title}</div>
                  {!compact && (
                    <div className="text-muted-foreground mt-1 text-xs">{t.desc}</div>
                  )}
                </div>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  );
}
