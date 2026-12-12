'use client';
import { useEffect, useState } from 'react';
import { useI18n } from '@/i18n';
import { api, fmtTime } from '@/components/ui';

export default function Audit() {
  const { t, locale } = useI18n();
  const [d, setD] = useState<any>(null);
  useEffect(() => { api('/api/audit').then(setD).catch(() => {}); }, []);
  if (!d) return <p className="muted">{t('c.loading')}</p>;
  return (
    <>
      <div className="page-head">
        <div><h1>{t('audit.title')}</h1><p className="muted" style={{ marginTop: 6 }}>{t('audit.sub')}</p></div>
        <div className="row">
          <span className={`badge ${d.chain.ok ? 'ok' : 'bad'}`}>{d.chain.ok ? t('dash.chainOk', { n: d.chain.count }) : t('dash.chainBad', { n: d.chain.brokenAt })}</span>
          <a className="btn sm" href="/api/audit?format=csv">{t('audit.export.csv')}</a>
          <a className="btn sm primary" href="/api/audit?format=json">{t('audit.export.json')}</a>
        </div>
      </div>
      <div className="card scroll-x">
        <table className="tbl">
          <thead><tr><th>#</th><th>{t('audit.time')}</th><th>{t('audit.action')}</th><th>{t('audit.detail')}</th><th>{t('audit.hash')}</th></tr></thead>
          <tbody>
            {d.entries.map((e: any) => (
              <tr key={e.id}>
                <td className="muted">{e.seq}</td>
                <td className="muted" style={{ whiteSpace: 'nowrap' }}>{fmtTime(e.createdAt, locale)}</td>
                <td><span className="badge">{e.action}</span></td>
                <td className="ltr-only">{e.detail}</td>
                <td className="mono muted ltr-only">{e.hash.slice(0, 12)}…</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
