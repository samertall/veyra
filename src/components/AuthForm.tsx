'use client';
import Link from 'next/link';
import { useState } from 'react';
import { useI18n } from '@/i18n';
import { DemoButton, LangSwitch, Logo, ThemeToggle, api } from '@/components/ui';

export default function AuthForm({ mode }: { mode: 'login' | 'register' }) {
  const { t } = useI18n();
  const [f, setF] = useState({ name: '', email: '', password: '' });
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setErr('');
    try {
      await api(`/api/auth/${mode}`, { body: f });
      window.location.href = '/app';
    } catch (e: any) {
      const key = `auth.err.${e.code}`;
      const msg = t(key);
      setErr(msg === key ? t('auth.err.generic') : msg);
      setBusy(false);
    }
  }

  return (
    <div className="auth-wrap">
      <div className="auth-tools row"><LangSwitch /><ThemeToggle /></div>
      <div className="card auth-card">
        <Logo />
        <h1>{t(`auth.${mode}.t`)}</h1>
        <form onSubmit={submit}>
          {mode === 'register' && (
            <label className="field">{t('auth.name')}<input autoComplete="name" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></label>
          )}
          <label className="field">{t('auth.email')}<input type="email" required autoComplete="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></label>
          <label className="field">{t('auth.password')}<input type="password" required minLength={mode === 'register' ? 8 : 1} autoComplete={mode === 'register' ? 'new-password' : 'current-password'} value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} /></label>
          {err && <div className="error" role="alert">{err}</div>}
          <button className="btn primary" disabled={busy}>{busy ? '…' : t(`auth.${mode}.btn`)}</button>
        </form>
        <div className="divider">{t('auth.or')}</div>
        <div className="stack">
          <DemoButton className="btn" label={t('auth.demo')} />
          <Link className="btn ghost sm" href={mode === 'login' ? '/register' : '/login'}>{t(mode === 'login' ? 'auth.toRegister' : 'auth.toLogin')}</Link>
        </div>
      </div>
    </div>
  );
}
