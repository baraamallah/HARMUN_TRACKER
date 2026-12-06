import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: '/public',
    name: 'HARMUN Tracker',
    short_name: 'HARMUN',
    description: 'Your Model United Nations conference workspace.',
    start_url: '/public',
    scope: '/',
    display: 'standalone',
    background_color: '#101b2f',
    theme_color: '#101b2f',
    icons: [
      { src: '/icon-192.png?v=rhhs-mun', sizes: '192x192', type: 'image/png' },
      { src: '/icon-512.png?v=rhhs-mun', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: '/icon-maskable.png?v=rhhs-mun', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  };
}
