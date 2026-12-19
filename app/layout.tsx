import type { Metadata, Viewport } from 'next';
import './globals.css';
import { Providers } from '@/components/providers';
import { AppShell } from '@/components/app-shell';

export const viewport: Viewport = {
  themeColor: '#1C1B18',
};

export const metadata: Metadata = {
  title: 'Sava — Arsip Tautan & Tiket Digital',
  description:
    'Arsip tiket taktil untuk menyimpan URL web dan video YouTube dengan kategori, tag, dan analitik.',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: 'Sava',
  },
  openGraph: {
    title: 'Sava — Arsip Tautan & Tiket Digital',
    description:
      'Arsip tiket taktil untuk menyimpan URL web dan video YouTube dengan kategori, tag, dan analitik.',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Sava — Arsip Tautan & Tiket Digital',
    description:
      'Arsip tiket taktil untuk menyimpan URL web dan video YouTube dengan kategori, tag, dan analitik.',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500;600&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap"
        />
      </head>
      <body suppressHydrationWarning className="paper-canvas min-h-screen overflow-x-hidden">
        <Providers>
          <AppShell>{children}</AppShell>
        </Providers>
      </body>
    </html>
  );
}
