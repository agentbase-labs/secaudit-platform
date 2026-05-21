'use client';

import { FileText, ShieldAlert, Wrench, Lock } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

const ITEMS = [
  {
    icon: ShieldAlert,
    title: 'Prioritized findings',
    desc: 'CVSS-scored issues, ranked by exploitability and impact.',
  },
  {
    icon: FileText,
    title: 'Reproduction steps',
    desc: 'Step-by-step proof of concept for every finding.',
  },
  {
    icon: Wrench,
    title: 'Remediation guidance',
    desc: 'Concrete fixes — code snippets, config changes, controls.',
  },
  {
    icon: Lock,
    title: 'Encrypted delivery',
    desc: 'Password-protected PDF, audit-logged downloads.',
  },
];

export function WhatsInReport() {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">What&apos;s in a report</CardTitle>
      </CardHeader>
      <CardContent>
        <ul className="space-y-4">
          {ITEMS.map((it) => (
            <li key={it.title} className="flex gap-3">
              <div className="bg-muted text-foreground flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-md">
                <it.icon className="h-4 w-4" />
              </div>
              <div>
                <div className="text-sm font-medium">{it.title}</div>
                <div className="text-muted-foreground text-xs">{it.desc}</div>
              </div>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}
