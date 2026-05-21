'use client';

import Link from 'next/link';
import { ShieldCheck, ArrowRight, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';

export function WelcomeHero({ name }: { name?: string | null }) {
  return (
    <div className="relative overflow-hidden rounded-xl border bg-gradient-to-br from-primary/10 via-background to-sky-500/5 p-8 md:p-10">
      <div className="absolute -right-12 -top-12 h-48 w-48 rounded-full bg-primary/10 blur-3xl" />
      <div className="absolute -bottom-16 -left-10 h-56 w-56 rounded-full bg-sky-500/10 blur-3xl" />

      <div className="relative flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
        <div className="max-w-2xl space-y-3">
          <div className="text-muted-foreground inline-flex items-center gap-2 rounded-full border bg-background/60 px-3 py-1 text-xs font-medium backdrop-blur">
            <Sparkles className="h-3.5 w-3.5 text-primary" />
            Pentest-as-a-Service
          </div>
          <h1 className="text-3xl font-bold tracking-tight md:text-4xl">
            {name ? `Welcome, ${name}.` : 'Welcome to SecAudit.'}
          </h1>
          <p className="text-muted-foreground text-base md:text-lg">
            Submit your first asset for a professional security review. We hand-test it,
            then deliver an encrypted PDF report with prioritized findings.
          </p>
        </div>
        <div className="flex flex-col gap-3 sm:flex-row md:flex-col md:items-end">
          <Link href="/dashboard/requests/new">
            <Button size="lg" className="gap-2">
              <ShieldCheck className="h-4 w-4" />
              Submit your first request
              <ArrowRight className="h-4 w-4" />
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
