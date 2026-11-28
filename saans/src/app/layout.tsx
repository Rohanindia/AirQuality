import type { Metadata } from 'next';
import { Geist, Geist_Mono } from 'next/font/google';
import './globals.css';

const geistSans = Geist({
  variable: '--font-sans',
  subsets: ['latin'],
  display: 'swap',
});

const geistMono = Geist_Mono({
  variable: '--font-mono',
  subsets: ['latin'],
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Saans — Urban Air Quality Assistant',
  description:
    'AI-powered assistant helping families and communities navigate urban air pollution with personalized low-emission routines, indoor air quality hacks, and sustainable alternatives.',
  keywords: ['air quality', 'AQI', 'pollution', 'smog', 'health', 'sustainability'],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable}`}>
      <body className="min-h-screen bg-[var(--color-background)] text-[var(--color-foreground)] antialiased">
        <a href="#main-content" className="skip-link">
          Skip to main content
        </a>
        <header
          role="banner"
          className="sticky top-0 z-40 border-b border-[var(--color-border)] bg-[var(--color-background)]/85 px-4 py-3.5 backdrop-blur-md"
        >
          <div className="mx-auto flex max-w-4xl items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-blue-500 to-cyan-500 shadow-sm shadow-blue-500/20">
                <svg
                  width="22"
                  height="22"
                  viewBox="0 0 32 32"
                  fill="none"
                  aria-hidden="true"
                  className="shrink-0 text-white"
                >
                  <path
                    d="M16 5c-2.5 5-7 7.5-7 12.5a7 7 0 0 0 14 0C23 12.5 18.5 10 16 5z"
                    fill="currentColor"
                    opacity="0.95"
                  />
                  <path
                    d="M16 12c-1.2 2.2-3 3.4-3 5.5a3 3 0 0 0 6 0c0-2.1-1.8-3.3-3-5.5z"
                    fill="#1d4ed8"
                    opacity="0.7"
                  />
                </svg>
              </div>
              <div>
                <h1 className="text-lg font-bold tracking-tight leading-tight">Saans</h1>
                <p className="text-xs text-[var(--color-muted)]">Urban Air Quality Assistant</p>
              </div>
            </div>
            <span className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-[var(--color-border)] bg-[var(--color-card)] px-3 py-1 text-xs font-medium text-[var(--color-muted)]">
              <span className="h-2 w-2 rounded-full bg-emerald-500" aria-hidden="true" />
              Live CAMS Forecast
            </span>
          </div>
        </header>
        <main id="main-content" role="main" className="mx-auto max-w-4xl px-4 sm:px-6 py-8">
          {children}
        </main>
        <footer
          role="contentinfo"
          className="border-t border-[var(--color-border)] px-4 py-6 text-center text-sm text-[var(--color-muted)]"
        >
          <div className="mx-auto max-w-5xl space-y-2">
            <p>
              Air quality data by{' '}
              <a
                href="https://open-meteo.com/"
                target="_blank"
                rel="noopener noreferrer"
                className="underline hover:text-[var(--color-foreground)]"
              >
                Open-Meteo.com
              </a>{' '}
              (CC BY 4.0). Data is modelled (CAMS), not real-time station readings.
            </p>
            <p className="font-medium">
              ⚕️ This tool provides general information only — not medical advice. Consult a
              healthcare professional for health concerns.
            </p>
            <p>
              Built for{' '}
              <a
                href="https://hack2skill.com"
                target="_blank"
                rel="noopener noreferrer"
                className="underline hover:text-[var(--color-foreground)]"
              >
                Hack2skill
              </a>{' '}
              PromptWars — Challenge 6
            </p>
          </div>
        </footer>
      </body>
    </html>
  );
}
