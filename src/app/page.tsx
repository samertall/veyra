'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useI18n } from '@/i18n';
import { DemoButton, Icon, LangSwitch, Logo, ThemeToggle, api } from '@/components/ui';

export default function Landing() {
  const { t } = useI18n();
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
    <>
      <header className="topbar">
        <div className="container row" style={{ flexWrap: 'nowrap' }}>
          <Logo />
          <nav className="navlinks">
            <a href="#platform">{t('nav.product')}</a>
            <a href="#industries">{t('nav.industries')}</a>
            <a href="#trust">{t('nav.security')}</a>
            <a href="#pricing">{t('nav.pricing')}</a>
          </nav>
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
          </div>
        </div>
      </header>

      <main>
        <section className="hero">
          <div className="container hero-grid">
            <div>
              <span className="badge info eyebrow"><i className="dot pulse" />{t('brand.tag')}</span>
              <h1>{t('hero.title')}</h1>
              <p className="sub">{t('hero.sub')}</p>
              <div className="ctas">
                <Link className="btn primary lg" href="/register">{t('hero.cta1')}</Link>
                <DemoButton className="btn lg" label={t('hero.cta2')} />
              </div>
              <p className="note">{t('hero.note')}</p>
            </div>
            <div className="card mock" aria-hidden>
              <div className="mock-head"><span>{t('hero.mock.title')}</span><span className="badge ok"><i className="dot pulse" />{t('hero.mock.running')}</span></div>
              <div className="mock-body">
                <div className="node ok"><span className="ico"><Icon name="chart" size={16} /></span>{t('hero.mock.s1')}</div><div className="link" />
                <div className="node ok"><span className="ico"><Icon name="link" size={16} /></span>{t('hero.mock.s2')}</div><div className="link" />
                <div className="node live"><span className="ico"><Icon name="flow" size={16} /></span>{t('hero.mock.s3')}</div><div className="link" />
                <div className="node warn"><span className="ico"><Icon name="check" size={16} /></span>{t('hero.mock.s4')}</div><div className="link" />
                <div className="node"><span className="ico"><Icon name="bolt" size={16} /></span>{t('hero.mock.s5')}</div>
              </div>
            </div>
          </div>
        </section>

        <section className="section" id="industries" style={{ paddingTop: 20 }}>
          <div className="container center">
            <h2 style={{ fontSize: 22 }}>{t('ind.title')}</h2>
            <div className="industries">
              {inds.map((i) => (<div className="ind" key={i}><b>{t(`ind.${i}`)}</b><span>{t(`ind.${i}.d`)}</span></div>))}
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
    </>
  );
}
