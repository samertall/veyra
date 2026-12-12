'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useI18n } from '@/i18n';
import { Icon, LangSwitch, Logo, ThemeToggle, api } from '@/components/ui';

export default function Shell({ user, persistent, children }: { user: { name: string; email: string; guest?: boolean }; persistent: boolean; children: React.ReactNode }) {
  const { t } = useI18n();
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(0);

  useEffect(() => {
    setOpen(false);
    api('/api/approvals').then((d) => setPending((d.approvals || []).filter((a: any) => a.status === 'pending').length)).catch(() => {});
  }, [path]);

  const items = [
    ['/app', 'dash', 'app.dashboard'], ['/app/workflows', 'flow', 'app.workflows'], ['/app/runs', 'play', 'app.runs'],
    ['/app/approvals', 'check', 'app.approvals'], ['/app/templates', 'tpl', 'app.templates'], ['/app/audit', 'shield', 'app.audit'], ['/app/settings', 'cog', 'app.settings'],
  ];
  const active = (href: string) => (href === '/app' ? path === '/app' : path.startsWith(href));

  return (
    <div className="shell">
      <div className="mobilebar">
        <button className="iconbtn" aria-label="Menu" onClick={() => setOpen(!open)}><Icon name="menu" /></button>
        <Logo href="/app" />
      </div>
      <aside className={`side ${open ? 'open' : ''}`}>
        <Logo href="/app" />
        <nav className="nav">
          {items.map(([href, ic, key]) => (
            <Link key={href} href={href} className={active(href) ? 'active' : ''}>
              <Icon name={ic} />{t(key)}
              {key === 'app.approvals' && pending > 0 && <span className="count">{pending}</span>}
            </Link>
          ))}
        </nav>
        <div className="side-foot">
          <div className="row"><LangSwitch /><ThemeToggle /></div>
          <div className="muted" style={{ fontSize: 12.5, padding: '0 4px', overflow: 'hidden', textOverflow: 'ellipsis' }}>{user.guest ? t('app.guest') : user.email}</div>
          <button className="btn sm" onClick={async () => { await api('/api/auth/logout', { method: 'POST', body: {} }); window.location.href = '/'; }}>
            <Icon name="out" size={16} />{t('app.logout')}
          </button>
        </div>
      </aside>
      <main className="main">
        {!persistent && <div className="banner">{t('app.demoBanner')}</div>}
        {children}
      </main>
    </div>
  );
}
