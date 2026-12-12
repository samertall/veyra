'use client';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import { useI18n } from '@/i18n';
import { StatusBadge, api, fmtDur, fmtTime } from '@/components/ui';

export default function RunDetail() {
  const { id } = useParams<{ id: string }>();
  const { t, locale } = useI18n();
  const [run, setRun] = useState<any>(null);
  const [approval, setApproval] = useState<any>(null);
  const [comment, setComment] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const d = await api(`/api/runs/${id}`);
    setRun(d.run);
    if (d.run.status === 'waiting') {
      const a = await api('/api/approvals');
      setApproval(a.approvals.find((x: any) => x.runId === id && x.status === 'pending') || null);
    } else setApproval(null);
  }, [id]);
  useEffect(() => { load().catch(() => {}); }, [load]);

  async function decide(approve: boolean) {
    if (!approval) return;
    setBusy(true);
    try { await api(`/api/approvals/${approval.id}`, { body: { approve, comment } }); setComment(''); await load(); } finally { setBusy(false); }
  }

  function exportEvidence() {
    const blob = new Blob([JSON.stringify(run, null, 2)], { type: 'application/json' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `veyra-run-${run.id}.json`; a.click();
  }

  if (!run) return <p className="muted">{t('c.loading')}</p>;
  const pin = (s: string) => (s === 'ok' ? '✓' : s === 'error' ? '!' : s === 'waiting' ? '…' : 'i');

  return (
    <>
      <div className="page-head">
        <div className="row"><Link href="/app/runs" className="btn ghost sm">← {t('c.back')}</Link><h1>{run.workflowName}</h1><StatusBadge status={run.status} />{run.dry && <span className="badge">{t('runs.dry')}</span>}</div>
        <button className="btn" onClick={exportEvidence}>{t('runs.export')}</button>
      </div>

      {approval && (
        <div className="card stack" style={{ marginBottom: 16, borderColor: 'var(--warn)' }}>
          <b>{t('runs.waitingFor')}</b>
          <p>{approval.message}</p>
          <input placeholder={t('runs.comment')} value={comment} onChange={(e) => setComment(e.target.value)} />
          <div className="row"><button className="btn primary" disabled={busy} onClick={() => decide(true)}>{t('runs.approve')}</button><button className="btn danger" disabled={busy} onClick={() => decide(false)}>{t('runs.reject')}</button></div>
        </div>
      )}

      <div className="grid cols-4" style={{ marginBottom: 16 }}>
        <div className="card kpi"><span className="l">{t('runs.trigger')}</span><span className="v" style={{ fontSize: 20 }}>{t(`tr.${run.trigger}`)}</span></div>
        <div className="card kpi"><span className="l">{t('runs.duration')}</span><span className="v" style={{ fontSize: 20 }}>{fmtDur(run.durationMs)}</span></div>
        <div className="card kpi"><span className="l">{t('runs.started')}</span><span className="v" style={{ fontSize: 16 }}>{fmtTime(run.startedAt, locale)}</span></div>
        <div className="card kpi"><span className="l">{t('wf.steps')}</span><span className="v" style={{ fontSize: 20 }}>{run.logs.length}</span></div>
      </div>

      <div className="editor-grid">
        <div className="card">
          <h2 className="sec">{t('runs.timeline')}</h2>
          <div className="timeline">
            {run.logs.map((l: any, i: number) => (
              <div className="tl" key={i}>
                <span className={`pin ${l.status}`}>{pin(l.status)}</span>
                <div>
                  <div className="row between"><b>{l.stepName}</b><span className="muted mono">{l.type} · {l.ms} ms</span></div>
                  {l.error && <div className="error" style={{ marginTop: 4 }}>{l.error}</div>}
                  {l.output !== undefined && <pre className="out ltr-only">{typeof l.output === 'string' ? l.output : JSON.stringify(l.output, null, 2)}</pre>}
                </div>
              </div>
            ))}
          </div>
        </div>
        <div className="stack">
          <div className="card"><h2 className="sec">{t('runs.input')}</h2><pre className="out ltr-only">{JSON.stringify(run.input, null, 2)}</pre></div>
          <div className="card"><h2 className="sec">{t('runs.vars')}</h2><pre className="out ltr-only">{JSON.stringify(run.vars, null, 2)}</pre></div>
        </div>
      </div>
    </>
  );
}
