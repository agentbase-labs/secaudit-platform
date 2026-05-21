'use client';

import { FileUp, Search, FileLock2 } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';

const STEPS = [
  {
    num: 1,
    icon: FileUp,
    title: 'Submit',
    desc: 'Tell us what you want tested. URL, mobile binary, IP range — pick a type and fill in scope.',
  },
  {
    num: 2,
    icon: Search,
    title: 'We test',
    desc: 'Our team runs vulnerability scans, manual pentests, and code review. We update status as we go.',
  },
  {
    num: 3,
    icon: FileLock2,
    title: 'Encrypted report',
    desc: 'Get a password-protected PDF with prioritized findings, reproduction steps, and remediation.',
  },
];

export function HowItWorks() {
  return (
    <div>
      <h2 className="mb-4 text-lg font-semibold">How it works</h2>
      <div className="grid gap-4 md:grid-cols-3">
        {STEPS.map((s) => (
          <Card key={s.num} className="relative">
            <CardContent className="space-y-3 pt-6">
              <div className="flex items-center gap-3">
                <div className="bg-primary/10 text-primary flex h-10 w-10 items-center justify-center rounded-lg">
                  <s.icon className="h-5 w-5" />
                </div>
                <div className="text-muted-foreground text-xs font-medium uppercase tracking-wider">
                  Step {s.num}
                </div>
              </div>
              <h3 className="font-semibold">{s.title}</h3>
              <p className="text-muted-foreground text-sm">{s.desc}</p>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
