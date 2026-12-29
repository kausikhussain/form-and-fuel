import type { Metadata, Viewport } from 'next';
import { Archivo } from 'next/font/google';
import '@/styles/tokens.css';
import '@/styles/globals.css';

const archivo = Archivo({
  subsets: ['latin'],
  axes: ['wdth'],
  weight: 'variable',
  display: 'swap',
  variable: '--font-archivo',
});

export const metadata: Metadata = {
  title: 'BAYLINE — Interactive 3D Car Showroom Concept',
  description:
    'An unofficial portfolio concept: a one-page, scroll-driven 3D automotive showroom featuring seven cars, paint switching, 0 to 100 simulation, wind tunnel airflow illustration, stunt photography, films, and a physics finale.',
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#05070a',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={archivo.variable}>
      <body>
        <a href="#main-content" className="skip-link">
          Skip to main content
        </a>
        {children}
      </body>
    </html>
  );
}
