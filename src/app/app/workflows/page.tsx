'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useI18n } from '@/i18n';
import { api } from '@/components/ui';

export default function Workflows() {
  const { t } = useI18n();
  const router = useRouter();
  const [list, setList] = useState<any[] | null>(null);

  useEffect(() => { api('/api/workflows').then((d) => setList(d.workflows)).catch(() => setList([])); }, []);

  async function create() {
    const d = await api('/api/workflows', { body: { name: t('wf.blank'), steps: [] } });
    router.push(`/app/workflows/${d.workflow.id}`);
  }

  return (
    <>
      <div className="page-head"><h1>{t('wf.title')}</h1><button className="btn primary" onClick={create}>+ {t('wf.new')}</button></div>
      {list === null ? <p className="muted">{t('c.loading')}</p> : list.length === 0 ? (
        <div className="card"><p className="muted">{t('wf.none')}</p><div className="row" style={{ marginTop: 14 }}><Link className="btn" href="/app/templates">{t('app.templates')}</Link></div></div>
      ) : (
        <div className="grid cols-3">
          {list.map((w) => (
            <Link key={w.id} href={`/app/workflows/${w.id}`} className="card stack" style={{ alignContent: 'start' }}>
              <div className="row between"><b style={{ fontSize: 16 }}>{w.name}</b><span className={`badge ${w.risk.level === 'high' ? 'bad' : w.risk.level === 'med' ? 'warn' : 'ok'}`}>{t(`wf.risk.${w.risk.level}`)} · {w.risk.score}</span></div>
              <p className="muted" style={{ fontSize: 13.5 }}>{w.description || '—'}</p>
              <div className="row"><span className="badge">{w.steps.length} {t('wf.steps')}</span>{w.trigger.schedule !== 'off' && <span className="badge info">{t(`wf.sched.${w.trigger.schedule}`)}</span>}</div>
            </Link>
          ))}
        </div>
      )}
    </>
  );
}
