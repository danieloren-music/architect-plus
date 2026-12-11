import type { Metadata } from 'next';
import { IBM_Plex_Mono, Schibsted_Grotesk } from 'next/font/google';
import { ThemeProvider } from '@/components/theme/ThemeProvider';
import '@xyflow/react/dist/style.css';
import './globals.css';

const sans = Schibsted_Grotesk({ subsets: ['latin'], variable: '--font-sans' });
const mono = IBM_Plex_Mono({ subsets: ['latin'], weight: ['400', '500'], variable: '--font-mono' });

export const metadata: Metadata = {
  title: 'Architect+',
  description: 'Design, inspect, animate and export AWS, Azure, Google Cloud and hybrid architecture diagrams.',
  icons: { icon: '/arc-logo-noback.png' },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${sans.variable} ${mono.variable}`}>
      <body>
        <ThemeProvider>{children}</ThemeProvider>
      </body>
    </html>
  );
}
