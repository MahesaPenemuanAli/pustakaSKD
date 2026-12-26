import type { Metadata } from 'next';
import { Plus_Jakarta_Sans, Newsreader, JetBrains_Mono } from 'next/font/google';
import './globals.css';

const sans = Plus_Jakarta_Sans({
  subsets: ['latin'],
  variable: '--font-sans',
  display: 'swap',
});

const serif = Newsreader({
  subsets: ['latin'],
  variable: '--font-serif',
  display: 'swap',
  adjustFontFallback: false,
});

const mono = JetBrains_Mono({
  subsets: ['latin'],
  variable: '--font-mono',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'PustakaSKD — Platform Persiapan CAT CPNS',
  description:
    'Aplikasi belajar persiapan SKD CPNS: Tryout SKD 110 standar CAT BKN, Latihan Soal Kustom, Materi TWK/TIU/TKP, dan Bank Soal Multi-Format ala Moodle.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id" className={`${sans.variable} ${serif.variable} ${mono.variable}`}>
      <body className="min-h-screen bg-paper-100 font-sans text-ink-900 antialiased">
        {children}
      </body>
    </html>
  );
}
