'use client';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useI18n } from '@/i18n';
import { StatusBadge, api, fmtDur, fmtTime } from '@/components/ui';

export default function Runs() {
  const { t, locale } = useI18n();
  const router = useRouter();
  const [runs, setRuns] = useState<any[] | null>(null);
  useEffect(() => { api('/api/runs').then((d) => setRuns(d.runs)).catch(() => setRuns([])); }, []);
  return (
    <>
      <div className="page-head"><h1>{t('runs.title')}</h1></div>
      <div className="card scroll-x">
        {runs === null ? <p className="muted">{t('c.loading')}</p> : runs.length === 0 ? <p className="muted">{t('c.empty')}</p> : (
          <table className="tbl">
            <thead><tr><th>{t('runs.workflow')}</th><th>{t('runs.status')}</th><th>{t('runs.trigger')}</th><th>{t('runs.duration')}</th><th>{t('runs.started')}</th></tr></thead>
            <tbody>
              {runs.map((r) => (
                <tr key={r.id} className="click" onClick={() => router.push(`/app/runs/${r.id}`)}>
                  <td><b>{r.workflowName}</b>{r.dry && <span className="badge" style={{ marginInlineStart: 8 }}>{t('runs.dry')}</span>}</td>
                  <td><StatusBadge status={r.status} /></td>
                  <td className="muted">{t(`tr.${r.trigger}`)}</td>
                  <td className="muted">{fmtDur(r.durationMs)}</td>
                  <td className="muted">{fmtTime(r.createdAt, locale)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </>
  );
}
