import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { Toaster } from 'sonner';
import { QueryProvider } from '@/lib/query-client';
import { SessionProvider } from '@/lib/session-context';
import { en } from '@/i18n/en';
import './globals.css';

export const metadata: Metadata = {
  title: en.brand,
  description: 'Cybersecurity testing platform',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>
        <QueryProvider>
          <SessionProvider>
            {children}
            <Toaster position="top-right" richColors />
          </SessionProvider>
        </QueryProvider>
      </body>
    </html>
  );
}
