import type { Metadata, Viewport } from 'next';
import { cookies } from 'next/headers';
import '@fontsource-variable/inter';
import '@fontsource/ibm-plex-sans-arabic/400.css';
import '@fontsource/ibm-plex-sans-arabic/500.css';
import '@fontsource/ibm-plex-sans-arabic/600.css';
import '@fontsource/ibm-plex-sans-arabic/700.css';
import './globals.css';
import { I18nProvider, type Lang, type Theme } from '@/i18n';

export const metadata: Metadata = {
  title: 'Veyra — Agents that run your business processes',
  description: 'Describe a process, review the workflow, and run it with approvals, guardrails and a tamper-evident audit trail. English, Arabic, Spanish, Russian and Ukrainian.',
};
export const viewport: Viewport = { themeColor: [{ media: '(prefers-color-scheme: light)', color: '#f7f8fc' }, { media: '(prefers-color-scheme: dark)', color: '#0b0d17' }] };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const jar = await cookies();
  const l = jar.get('lang')?.value;
  const lang: Lang = l === 'ar' || l === 'es' || l === 'ru' || l === 'uk' ? l : 'en';
  const th = jar.get('theme')?.value;
  const theme: Theme = th === 'light' || th === 'dark' ? th : 'system';
  return (
    <html lang={lang} dir={lang === 'ar' ? 'rtl' : 'ltr'} data-theme={theme === 'system' ? undefined : theme} suppressHydrationWarning>
      <body>
        <I18nProvider initialLang={lang} initialTheme={theme}>
          {children}
        </I18nProvider>
      </body>
    </html>
  );
}
