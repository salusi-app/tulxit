import type { Metadata, Viewport } from 'next';
import { Comic_Neue, Inter } from 'next/font/google';
import Shell from '@/components/Shell';
import PwaRegister from '@/components/PwaRegister';
import './globals.css';

// Inter di-host sendiri saat build (tanpa permintaan ke Google saat runtime; tidak memblokir render).
const inter = Inter({ subsets: ['latin'], display: 'swap', variable: '--font-inter' });
// Cadangan mirip Comic Sans untuk tool Coret-coret di perangkat tanpa Comic Sans (Android/Linux). preload:false = hanya diunduh bila dipakai.
const comic = Comic_Neue({ subsets: ['latin'], weight: ['400', '700'], display: 'swap', variable: '--font-comic', preload: false });

export const metadata: Metadata = {
  title: 'Tulxit',
  description: 'A collection of everyday developer tools. Everything is processed in your browser.',
  manifest: '/manifest.webmanifest',
  icons: {
    icon: [
      { url: '/favicon-32.png?v=2', sizes: '32x32', type: 'image/png' },
      { url: '/icon-192.png?v=2', sizes: '192x192', type: 'image/png' },
      { url: '/logo_dark.png?v=2', sizes: '500x500', type: 'image/png' },
    ],
    shortcut: '/favicon.ico?v=2',
    apple: '/apple-touch-icon.png?v=2',
  },
  appleWebApp: { capable: true, title: 'Tulxit', statusBarStyle: 'default' },
};

export const viewport: Viewport = { themeColor: '#61afef', width: 'device-width', initialScale: 1, viewportFit: 'cover' };

// Terapkan tema tersimpan sebelum render pertama agar tidak berkedip.
const themeScript = `try{var s=JSON.parse(localStorage.getItem('tulxit:settings')||localStorage.getItem('palugada:settings')||'{}').state;if(s&&s.theme&&s.theme!=='system')document.documentElement.dataset.theme=s.theme}catch(e){}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${inter.variable} ${comic.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>
        <Shell>{children}</Shell>
        <PwaRegister />
      </body>
    </html>
  );
}
