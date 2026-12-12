'use client';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useI18n } from '@/i18n';
import { api } from '@/components/ui';

export default function Templates() {
  const { t } = useI18n();
  const router = useRouter();
  const [list, setList] = useState<any[]>([]);
  const [busy, setBusy] = useState('');
  useEffect(() => { api('/api/templates').then((d) => setList(d.templates)); }, []);

  async function use(key: string) {
    setBusy(key);
    try { const d = await api('/api/workflows', { body: { template: key } }); router.push(`/app/workflows/${d.workflow.id}`); } finally { setBusy(''); }
  }

  return (
    <>
      <div className="page-head"><div><h1>{t('tpl.title')}</h1><p className="muted" style={{ marginTop: 6 }}>{t('tpl.sub')}</p></div></div>
      <div className="grid cols-3">
        {list.map((x) => (
          <div className="card tpl" key={x.key}>
            <div className="row between"><span className="badge info">{t(`ind.${x.industry}`)}</span><span className="muted" style={{ fontSize: 12.5 }}>{x.minutesPerRun} {t('tpl.minutes')}</span></div>
            <h3>{x.name}</h3>
            <p>{x.description}</p>
            <div className="row" style={{ marginTop: 14 }}><span className="badge">{x.steps.length} {t('wf.steps')}</span><span className="spacer" /><button className="btn primary sm" disabled={busy === x.key} onClick={() => use(x.key)}>{t('tpl.use')}</button></div>
          </div>
        ))}
      </div>
    </>
  );
}
