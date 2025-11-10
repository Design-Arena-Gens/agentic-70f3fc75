import type { Metadata } from 'next';
import './globals.css';
import { ReactNode } from 'react';
import { Providers } from '@/components/providers';

export const metadata: Metadata = {
  title: 'TransitFlow | Intelligent Transportation Platform',
  description:
    'Enterprise logistics platform with real-time multimodal tracking, AI-driven optimization, and automated compliance workflows.'
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className="bg-slate-950">
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
