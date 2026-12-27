'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useI18n } from '@/i18n';
import { StatusBadge, api, fmtDur, fmtTime } from '@/components/ui';

export default function Dashboard() {
  const { t, locale } = useI18n();
  const router = useRouter();
  const [s, setS] = useState<any>(null);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  useEffect(() => { api('/api/stats').then(setS).catch(() => setErr(t('s.failed'))); }, []);

  async function generate() {
    setBusy(true); setErr('');
    try {
      const d = await api('/api/generate', { body: { description: text } });
      router.push(`/app/workflows/${d.workflow.id}`);
    } catch (e: any) { setErr(e.message); setBusy(false); }
  }

  if (!s && err) return <div role="alert" className="row">{err} <button className="btn" onClick={() => window.location.reload()}>{t('dash.title')} ↻</button></div>;
  if (!s) return <p className="muted">{t('c.loading')}</p>;
  const max = Math.max(1, ...s.days.map((d: any) => d.completed + d.failed));
  const money = new Intl.NumberFormat(locale, { style: 'currency', currency: s.currency || 'USD', maximumFractionDigits: 0 }).format(s.moneySaved);

  return (
    <>
      <div className="page-head"><h1>{t('dash.title')}</h1></div>

      <div className="grid cols-4">
        <div className="card kpi"><span className="l">{t('dash.runs')}</span><span className="v">{s.runs}</span></div>
        <div className="card kpi"><span className="l">{t('dash.success')}</span><span className="v">{s.successRate == null ? '—' : `${s.successRate}%`}</span></div>
        <div className="card kpi"><span className="l">{t('dash.hours')}</span><span className="v">{s.hoursSaved}</span></div>
        <div className="card kpi"><span className="l">{t('dash.money')}</span><span className="v">{money}</span></div>
      </div>

      <div className="grid insights">
        <div className="card">
          <h2 className="sec">{t('dash.chart')}</h2>
          <div className="legend"><span>{t('s.completed')}</span><span>{t('s.failed')}</span></div>
          <div className="chart" role="img" aria-label={t('dash.chart')}>
            {s.days.map((d: any) => (
              <div className="col" key={d.day} title={`${d.day}: ${d.completed} / ${d.failed}`}>
                <div className="bar bad" style={{ height: `${(d.failed / max) * 100}%` }} />
                <div className="bar ok" style={{ height: `${(d.completed / max) * 100}%` }} />
              </div>
            ))}
          </div>
          <div className="chart-x">{s.days.map((d: any, i: number) => (<span key={d.day}>{i % 2 === 0 ? d.day : ''}</span>))}</div>
        </div>
        <div className="card stack">
          <h2 className="sec">{t('dash.chain')}</h2>
          <div>
            <span className={`badge ${s.chain.ok ? 'ok' : 'bad'}`}>
              {s.chain.ok ? t('dash.chainOk', { n: s.chain.count }) : t('dash.chainBad', { n: s.chain.brokenAt })}
            </span>
          </div>
          <div className="row"><span className="badge warn">{s.pendingApprovals}</span><Link href="/app/approvals" className="muted">{t('dash.pending')} →</Link></div>
        </div>
      </div>

      <div className="card" style={{ marginTop: 16 }}>
        <h2 className="sec">{t('dash.quick.t')}</h2>
        <div className="stack">
          <textarea aria-label={t('dash.quick.t')} placeholder={t('dash.quick.ph')} value={text} onChange={(e) => setText(e.target.value)} />
          <div className="row">
            <button className="btn primary" disabled={busy || text.trim().length < 8} onClick={generate}>{busy ? t('dash.generating') : t('dash.quick.btn')}</button>
            {err && <span className="error">{err}</span>}
          </div>
        </div>
      </div>

      <div className="grid cols-2" style={{ marginTop: 16 }}>
        <div className="card">
          <h2 className="sec">{t('dash.drift')}</h2>
          {s.drift.length === 0 ? <p className="muted">{t('dash.noDrift')}</p> : (
            <div className="stack">{s.drift.map((d: any) => (
              <Link key={d.workflowId} href={`/app/workflows/${d.workflowId}`} className="row between">
                <b>{d.name}</b><span className="badge warn">{t(`dash.drift.${d.kind}`, { recent: d.recent, baseline: d.baseline })}</span>
              </Link>
            ))}</div>
          )}
        </div>
        <div className="card">
          <h2 className="sec">{t('dash.risk')}</h2>
          {s.highRisk.length === 0 ? <p className="muted">{t('dash.noRisk')}</p> : (
            <div className="stack">{s.highRisk.map((r: any) => (
              <Link key={r.id} href={`/app/workflows/${r.id}`} className="row between"><b>{r.name}</b><span className="badge bad">{r.score}/100</span></Link>
            ))}</div>
          )}
        </div>
      </div>

      <div className="card" style={{ marginTop: 16 }}>
        <h2 className="sec">{t('dash.recent')}</h2>
        {s.recent.length === 0 ? <p className="muted">{t('c.empty')}</p> : (
          <div className="scroll-x"><table className="tbl"><tbody>
            {s.recent.map((r: any) => (
              <tr key={r.id} className="click" onClick={() => router.push(`/app/runs/${r.id}`)}>
                <td><b>{r.workflowName}</b>{r.dry && <span className="badge" style={{ marginInlineStart: 8 }}>{t('runs.dry')}</span>}</td>
                <td><StatusBadge status={r.status} /></td>
                <td className="muted">{fmtDur(r.durationMs)}</td>
                <td className="muted">{fmtTime(r.createdAt, locale)}</td>
              </tr>
            ))}
          </tbody></table></div>
        )}
      </div>
    </>
  );
}
