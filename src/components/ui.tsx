'use client';
import Link from 'next/link';
import { useI18n, LANGS, type Lang } from '@/i18n';
import { useEffect, useId, useState, type ReactNode } from 'react';

export function Logo({ href = '/' }: { href?: string }) {
  const gid = useId().replace(/:/g, '');
  return (
  <Link href={href} className="logo" aria-label="Veyra">
    <svg viewBox="0 0 32 32" aria-hidden>
      <defs>
        <linearGradient id={gid} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#5046e5" /><stop offset="1" stopColor="#0ea5a4" /></linearGradient>
      </defs>
      <rect width="32" height="32" rx="9" fill={`url(#${gid})`} />
      <path d="M8 10l8 13 8-13" stroke="#fff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" fill="none" />
      <circle cx="16" cy="9" r="2" fill="#fff" />
    </svg>
    Veyra
  </Link>
  );
}

export function LangSwitch() {
  const { lang, setLang, t } = useI18n();
  return (
    <select className="sel" aria-label={t('lang.label')} value={lang} onChange={(e) => setLang(e.target.value as Lang)}>
      {LANGS.map((l) => (<option key={l.code} value={l.code}>{l.label}</option>))}
    </select>
  );
}

export function ThemeToggle() {
  const { theme, setTheme, t } = useI18n();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  // Cycle light <-> dark; the first click from "system" picks the opposite of what the OS currently shows.
  const isDark = mounted && (theme === 'dark' || (theme === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches));
  return (
    <button className="iconbtn" aria-label={isDark ? t('theme.light') : t('theme.dark')} title={isDark ? t('theme.light') : t('theme.dark')} onClick={() => setTheme(isDark ? 'light' : 'dark')}>
      {isDark ? (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></svg>
      ) : (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 12.8A9 9 0 1111.2 3a7 7 0 009.8 9.8z" /></svg>
      )}
    </button>
  );
}

export function StatusBadge({ status }: { status: string }) {
  const { t } = useI18n();
  const cls = status === 'completed' || status === 'approved' ? 'ok' : status === 'failed' || status === 'rejected' ? 'bad' : status === 'waiting' || status === 'pending' ? 'warn' : 'info';
  return (<span className={`badge ${cls}`}><i className={`dot ${status === 'running' ? 'pulse' : ''}`} />{t(`s.${status}`)}</span>);
}

export const Icon = ({ name, size = 18 }: { name: string; size?: number }) => {
  const p: Record<string, ReactNode> = {
    dash: <><rect x="3" y="3" width="7" height="9" rx="1.5" /><rect x="14" y="3" width="7" height="5" rx="1.5" /><rect x="14" y="12" width="7" height="9" rx="1.5" /><rect x="3" y="16" width="7" height="5" rx="1.5" /></>,
    flow: <><circle cx="6" cy="6" r="2.5" /><circle cx="18" cy="12" r="2.5" /><circle cx="6" cy="18" r="2.5" /><path d="M8.5 6H12a3 3 0 013 3v0M8.5 18H12a3 3 0 003-3v0" /></>,
    play: <><circle cx="12" cy="12" r="9" /><path d="M10 8.5l6 3.5-6 3.5z" /></>,
    check: <><circle cx="12" cy="12" r="9" /><path d="M8 12.5l3 3 5-6" /></>,
    tpl: <><rect x="3" y="4" width="18" height="16" rx="2" /><path d="M3 9h18M9 9v11" /></>,
    shield: <path d="M12 3l8 3v6c0 4.5-3.2 8-8 9-4.8-1-8-4.5-8-9V6z M9 12l2.2 2.2L15.5 10" />,
    cog: <><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.7 1.7 0 00.3 1.8l.1.1a2 2 0 11-2.8 2.8l-.1-.1a1.7 1.7 0 00-1.8-.3 1.7 1.7 0 00-1 1.5V21a2 2 0 11-4 0v-.1a1.7 1.7 0 00-1.1-1.5 1.7 1.7 0 00-1.8.3l-.1.1a2 2 0 11-2.8-2.8l.1-.1a1.7 1.7 0 00.3-1.8 1.7 1.7 0 00-1.5-1H3a2 2 0 110-4h.1a1.7 1.7 0 001.5-1.1 1.7 1.7 0 00-.3-1.8l-.1-.1a2 2 0 112.8-2.8l.1.1a1.7 1.7 0 001.8.3H9a1.7 1.7 0 001-1.5V3a2 2 0 114 0v.1a1.7 1.7 0 001 1.5 1.7 1.7 0 001.8-.3l.1-.1a2 2 0 112.8 2.8l-.1.1a1.7 1.7 0 00-.3 1.8V9a1.7 1.7 0 001.5 1H21a2 2 0 110 4h-.1a1.7 1.7 0 00-1.5 1z" /></>,
    bolt: <path d="M13 2L4 14h7l-1 8 9-12h-7z" />,
    eye: <><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" /><circle cx="12" cy="12" r="3" /></>,
    chart: <path d="M4 20V4M4 20h16M8 16v-5M12 16V8M16 16v-3" />,
    lock: <><rect x="5" y="11" width="14" height="9" rx="2" /><path d="M8 11V8a4 4 0 018 0v3" /></>,
    link: <path d="M10 14a4 4 0 005.7 0l3-3a4 4 0 00-5.7-5.7l-1 1M14 10a4 4 0 00-5.7 0l-3 3a4 4 0 005.7 5.7l1-1" />,
    wand: <path d="M15 4l5 5L9 20l-5-5zM14 5l1-2M19 10l2-1M18 3v2M21 6h-2" />,
    menu: <path d="M4 7h16M4 12h16M4 17h16" />,
    out: <path d="M15 4h4a1 1 0 011 1v14a1 1 0 01-1 1h-4M10 16l-4-4 4-4M6 12h10" />,
  };
  return (<svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>{p[name]}</svg>);
};

export function fmtTime(ts: number, locale: string) {
  return new Date(ts).toLocaleString(locale, { dateStyle: 'medium', timeStyle: 'short' });
}

export function fmtDur(ms?: number) {
  if (ms == null) return '—';
  return ms < 1000 ? `${ms} ms` : `${(ms / 1000).toFixed(1)} s`;
}

export async function api<T = any>(url: string, opts: { method?: string; body?: unknown } = {}): Promise<T> {
  const res = await fetch(url, {
    method: opts.method || (opts.body ? 'POST' : 'GET'),
    headers: opts.body ? { 'content-type': 'application/json' } : undefined,
    body: opts.body ? JSON.stringify(opts.body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error(data.error || 'error'), { status: res.status, code: data.error });
  return data as T;
}

export function DemoButton({ className, label }: { className: string; label: string }) {
  const [busy, setBusy] = useState(false);
  return (
    <button
      className={className}
      disabled={busy}
      onClick={async () => {
        setBusy(true);
        try { await api('/api/auth/demo', { method: 'POST', body: {} }); window.location.href = '/app'; }
        catch { setBusy(false); }
      }}
    >
      {busy ? '…' : label}
    </button>
  );
}
