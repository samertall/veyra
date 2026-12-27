'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useI18n } from '@/i18n';
import { DemoButton, Icon, LangSwitch, Logo, ThemeToggle, api } from '@/components/ui';

export default function Landing() {
  const { t, lang } = useI18n();
  const [menu, setMenu] = useState(false);
  const [large, setLarge] = useState(true);
  const [approved, setApproved] = useState(false);
  const waiting = large && !approved;
  const [title, end, variance, reset, menuLabel] = {
    en: ['Automate the work.', 'Keep control.', 'Invoice variance', 'Reset', 'Menu'],
    ar: ['أتمت مهامك.', 'والقرار لك.', 'فرق الفاتورة', 'إعادة ضبط', 'القائمة'],
    es: ['Automatiza el trabajo.', 'Mantén el control.', 'Diferencia de factura', 'Reiniciar', 'Menú'],
    ru: ['Автоматизируйте работу.', 'Сохраняйте контроль.', 'Расхождение в счёте', 'Сбросить', 'Меню'],
    uk: ['Автоматизуйте роботу.', 'Зберігайте контроль.', 'Розбіжність у рахунку', 'Скинути', 'Меню'],
  }[lang];
  const [authed, setAuthed] = useState(false);
  useEffect(() => { api('/api/auth/me').then((d) => setAuthed(!!d.user)).catch(() => {}); }, []);

  const feats = [
    ['wand', 'builder'], ['check', 'approvals'], ['lock', 'guard'], ['link', 'audit'], ['play', 'dry'],
    ['eye', 'drift'], ['shield', 'risk'], ['chart', 'roi'], ['bolt', 'pii'],
  ];
  const inds = ['financial', 'insurance', 'logistics', 'healthcare', 'legal', 'manufacturing'];
  const plans = [
    { k: 'free', href: '/register' }, { k: 'team', href: '/register', pop: true }, { k: 'ent', href: '/register' },
  ];

  return (
    <div className="veyra">
      <header className="topbar" onKeyDown={e => {
        if (e.key === 'Escape' && menu) {
          setMenu(false);
          document.getElementById('menu-toggle')?.focus();
        }
      }} onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget)) setMenu(false); }}>
        <div className="container row" style={{ flexWrap: 'nowrap' }}>
          <Logo />
          <div className="spacer" />
          <div className="tools">
            <LangSwitch />
            <ThemeToggle />
            {authed ? (
              <Link className="btn primary sm" href="/app">{t('nav.app')}</Link>
            ) : (
              <>
                <Link className="btn ghost sm hide-sm" href="/login">{t('nav.login')}</Link>
                <Link className="btn primary sm" href="/register">{t('nav.signup')}</Link>
              </>
            )}
            <button id="menu-toggle" className="iconbtn compact" aria-label={menuLabel} aria-controls="sections" aria-expanded={menu} onClick={() => setMenu(!menu)}><Icon name="menu" /></button>
          </div>
          <nav id="sections" className={menu ? "navlinks expanded" : "navlinks"} onClick={() => setMenu(false)}>
            <a href="#platform">{t('nav.product')}</a>
            <a href="#industries">{t('nav.industries')}</a>
            <a href="#trust">{t('nav.security')}</a>
            <a href="#pricing">{t('nav.pricing')}</a>
            <Link className="compact" href={authed ? "/app" : "/register"}>{t(authed ? "nav.app" : "nav.signup")}</Link>
            {!authed && <Link className="compact" href="/login">{t('nav.login')}</Link>}
          </nav>
        </div>
      </header>

      <main>
        <section className="hero">
          <div className="container hero-grid">
            <div>
              <span className="eyebrow"><Icon name="flow" />{t('brand.tag')}</span>
              <h1>{title} <em>{end}</em></h1>
              <p className="sub">{lang === 'en' ? 'Describe a process in plain language. Veyra builds an AI workflow that runs across your tools, pauses for approvals, and records every step.' : t('hero.sub')}</p>
              <div className="ctas">
                <Link className="btn primary lg" href={authed ? '/app' : '/register'}>{t(authed ? 'nav.app' : 'hero.cta1')} <span aria-hidden>→</span></Link>
                <DemoButton className="btn lg" label={t('hero.cta2')} />
              </div>
              <p className="note">{t('hero.note')}</p>
            </div>
            <div className="simulation">
              <div className="sim-head"><Icon name="flow" />{t('hero.mock.title')}<small>{t('c.dry')}</small></div>
              <div className="scenario">
                {variance}
                <div role="group" aria-label={variance}>
                  {[1, 4].map(n => <button key={n} aria-pressed={large === (n === 4)}
                    onClick={() => { setLarge(n === 4); setApproved(false); }}>{n}%</button>)}
                </div>
              </div>
              <ol className="path">
                {['chart', 'link', 'flow', 'shield', 'bolt'].map((icon, i) => {
                  if (i === 3 && !large) return null;
                  const active = i === 3 && waiting;
                  const done = i < 3 || !waiting;
                  return <li key={icon} className={active ? 'active' : done ? 'done' : 'queued'}>
                    <i><Icon name={icon} size={17} /></i>
                    {t('hero.mock.s' + (i + 1))}
                    {done && <b aria-label={t('s.completed')} role="img"><Icon name="check" size={15} /></b>}
                  </li>;
                })}
              </ol>
              <div className="sim-foot">
                <span role="status" className={waiting ? 'hold' : ''}>{t(waiting ? 's.waiting' : 's.completed')}</span>
                <button onClick={() => { setLarge(true); setApproved(waiting); }}>{waiting ? t('runs.approve') : reset}</button>
              </div>
            </div>
          </div>
        </section>

        <section className="section" id="industries">
          <div className="container center">
            <h2 style={{ fontSize: 22 }}>{t('ind.title')}</h2>
            <div className="industries">
              {inds.map((i, index) => (<div className="ind" key={i}>
                <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" strokeLinecap="round" aria-hidden>
                  <path d={[
                    'M2 9L12 3L22 9ZM5 12V18M12 12V18M19 12V18M2 21H22',
                    'M12 2L21 6V11Q21 18 12 22Q3 18 3 11V6ZM8 12L11 15L16 9',
                    'M2 17V5H15V17H9M2 17H4M15 9H19L22 13V17H20M9 17a2.5 2.5 0 1 1-5 0a2.5 2.5 0 1 1 5 0M20 17a2.5 2.5 0 1 1-5 0a2.5 2.5 0 1 1 5 0',
                    'M9 3H15V9H21V15H15V21H9V15H3V9H9Z',
                    'M12 3V21M6 21H18M4 7L20 5M5 7L2 14Q5 18 8 14ZM19 5L16 12Q19 16 22 12Z',
                    'M3 21V4H7L8 12L15 8V12L21 8V21ZM7 17H8M12 17H13M17 17H18'
                  ][index]} />
                </svg><b>{t(`ind.${i}`)}</b><span>{t(`ind.${i}.d`)}</span></div>))}
            </div>
          </div>
        </section>

        <section className="section alt" id="platform">
          <div className="container">
            <div className="head center"><h2>{t('how.title')}</h2><p className="lead">{t('how.sub')}</p></div>
            <div className="grid cols-3">
              {[1, 2, 3].map((n) => (
                <div className="card" key={n}><div className="step-num">{n}</div><h3>{t(`how.${n}.t`)}</h3><p className="muted" style={{ marginTop: 8 }}>{t(`how.${n}.d`)}</p></div>
              ))}
            </div>
          </div>
        </section>

        <section className="section">
          <div className="container">
            <div className="head center"><h2>{t('feat.title')}</h2><p className="lead">{t('feat.sub')}</p></div>
            <div className="grid cols-3">
              {feats.map(([ic, k]) => (
                <div className="card feat flat" key={k}><span className="ico"><Icon name={ic} /></span><h3>{t(`feat.${k}.t`)}</h3><p>{t(`feat.${k}.d`)}</p></div>
              ))}
            </div>
          </div>
        </section>

        <section className="section alt" id="trust">
          <div className="container">
            <div className="head center"><h2>{t('sec.title')}</h2><p className="lead">{t('sec.sub')}</p></div>
            <div className="grid cols-3">
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <div className="card flat" key={n}><h3 style={{ fontSize: 16 }}>{t(`sec.${n}.t`)}</h3><p className="muted" style={{ marginTop: 6 }}>{t(`sec.${n}.d`)}</p></div>
              ))}
            </div>
          </div>
        </section>

        <section className="section" id="pricing">
          <div className="container">
            <div className="head center"><h2>{t('price.title')}</h2><p className="lead">{t('price.sub')}</p></div>
            <div className="grid cols-3">
              {plans.map((p) => (
                <div key={p.k} className={`card plan ${p.pop ? 'pop' : ''}`}>
                  <div className="row between"><h3>{t(`price.${p.k}.n`)}</h3>{p.pop && <span className="badge info">{t('price.pop')}</span>}</div>
                  <div className="price">{t(`price.${p.k}.p`)}</div>
                  <ul>{t(`price.${p.k}.b`).split('|').map((b) => (<li key={b}>{b}</li>))}</ul>
                  <Link className={`btn ${p.pop ? 'primary' : ''}`} href={p.href}>{t('price.cta')}</Link>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="section" style={{ paddingTop: 0 }}>
          <div className="container">
            <div className="cta-band">
              <h2>{t('cta.title')}</h2>
              <p>{t('cta.sub')}</p>
              <DemoButton className="btn lg" label={t('hero.cta2')} />
            </div>
          </div>
        </section>
      </main>

      <footer className="footer">
        <div className="container row"><Logo /><span>© {new Date().getFullYear()} Veyra. {t('footer.rights')}</span></div>
      </footer>
    </div>
  );
}
