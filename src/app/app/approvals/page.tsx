'use client';
import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { useI18n } from '@/i18n';
import { StatusBadge, api, fmtTime } from '@/components/ui';

export default function Approvals() {
  const { t, locale } = useI18n();
  const [list, setList] = useState<any[] | null>(null);
  const [comments, setComments] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState('');
  const load = useCallback(() => api('/api/approvals').then((d) => setList(d.approvals)).catch(() => setList([])), []);
  useEffect(() => { load(); }, [load]);

  async function decide(id: string, approve: boolean) {
    setBusy(id);
    try { await api(`/api/approvals/${id}`, { body: { approve, comment: comments[id] || '' } }); await load(); } finally { setBusy(''); }
  }

  return (
    <>
      <div className="page-head"><h1>{t('appr.title')}</h1></div>
      {list === null ? <p className="muted">{t('c.loading')}</p> : list.length === 0 ? <div className="card"><p className="muted">{t('appr.none')}</p></div> : (
        <div className="stack">
          {list.map((a) => (
            <div className="card stack" key={a.id} style={a.status === 'pending' ? { borderColor: 'var(--warn)' } : undefined}>
              <div className="row between"><b>{a.workflowName} · {a.stepName}</b><StatusBadge status={a.status} /></div>
              <p>{a.message}</p>
              <div className="muted" style={{ fontSize: 13 }}>{t('appr.requested')}: {fmtTime(a.createdAt, locale)}{a.decidedAt ? ` · ${t('appr.decided')}: ${fmtTime(a.decidedAt, locale)}` : ''}{a.comment ? ` · “${a.comment}”` : ''}</div>
              {a.status === 'pending' ? (
                <div className="row">
                  <input style={{ flex: 1, minWidth: 180 }} placeholder={t('runs.comment')} value={comments[a.id] || ''} onChange={(e) => setComments({ ...comments, [a.id]: e.target.value })} />
                  <button className="btn primary" disabled={busy === a.id} onClick={() => decide(a.id, true)}>{t('runs.approve')}</button>
                  <button className="btn danger" disabled={busy === a.id} onClick={() => decide(a.id, false)}>{t('runs.reject')}</button>
                </div>
              ) : null}
              <Link className="muted" href={`/app/runs/${a.runId}`}>{t('c.open')} →</Link>
            </div>
          ))}
        </div>
      )}
    </>
  );
}
