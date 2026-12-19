import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Sava — Arsip Tautan & Tiket Digital',
    short_name: 'Sava',
    description:
      'Arsip tiket taktil untuk menyimpan URL web dan video YouTube dengan kategori, tag, dan analitik.',
    start_url: '/',
    display: 'standalone',
    background_color: '#F4EFE4',
    theme_color: '#1C1B18',
    icons: [
      {
        src: '/icon-192.png',
        sizes: '192x192',
        type: 'image/png',
      },
      {
        src: '/icon-512.png',
        sizes: '512x512',
        type: 'image/png',
      },
      {
        src: '/icon-maskable-512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'maskable',
      },
    ],
  };
}
