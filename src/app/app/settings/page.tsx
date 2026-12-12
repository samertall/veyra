'use client';
import { useEffect, useState } from 'react';
import { useI18n, LANGS, type Lang } from '@/i18n';
import { api } from '@/components/ui';

export default function Settings() {
  const { t, lang, setLang, theme, setTheme } = useI18n();
  const [me, setMe] = useState<any>(null);
  const [f, setF] = useState({ name: '', hourlyRate: 40, currency: 'USD' });
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    api('/api/auth/me').then((d) => { setMe(d); if (d.user) setF({ name: d.user.name, hourlyRate: d.user.hourlyRate, currency: d.user.currency }); });
  }, []);
  if (!me) return <p className="muted">{t('c.loading')}</p>;

  async function save() {
    await api('/api/settings', { method: 'PUT', body: f });
    setSaved(true); setTimeout(() => setSaved(false), 1600);
  }

  return (
    <>
      <div className="page-head"><h1>{t('set.title')}</h1></div>
      <div className="grid cols-2">
        <div className="card stack">
          <h2 className="sec">{t('set.profile')}</h2>
          <label className="field">{t('auth.name')}<input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></label>
          <div className="two">
            <label className="field">{t('set.rate')}<input type="number" min={0} value={f.hourlyRate} onChange={(e) => setF({ ...f, hourlyRate: Number(e.target.value) })} /></label>
            <label className="field">{t('set.currency')}<select value={f.currency} onChange={(e) => setF({ ...f, currency: e.target.value })}>{['USD', 'EUR', 'GBP', 'JOD', 'AED', 'SAR', 'UAH', 'RUB'].map((c) => <option key={c}>{c}</option>)}</select></label>
          </div>
          <div className="row"><button className="btn primary" onClick={save}>{t('c.save')}</button>{saved && <span className="badge ok">{t('c.saved')}</span>}</div>
        </div>
        <div className="card stack">
          <h2 className="sec">{t('set.appearance')}</h2>
          <label className="field">{t('lang.label')}<select value={lang} onChange={(e) => setLang(e.target.value as Lang)}>{LANGS.map((l) => <option key={l.code} value={l.code}>{l.label}</option>)}</select></label>
          <div className="row">
            {(['light', 'dark', 'system'] as const).map((th) => (
              <button key={th} className={`btn sm ${theme === th ? 'primary' : ''}`} onClick={() => setTheme(th)}>{th === 'system' ? t('set.system') : t(`theme.${th}`)}</button>
            ))}
          </div>
        </div>
        <div className="card stack">
          <h2 className="sec">{t('set.ai')}</h2>
          <span className={`badge ${me.ai ? 'ok' : 'warn'}`}>{me.ai ? t('set.aiOn') : t('set.aiOff')}</span>
        </div>
        <div className="card stack">
          <h2 className="sec">{t('set.storage')}</h2>
          <span className={`badge ${me.storage === 'postgres' ? 'ok' : 'warn'}`}>{me.storage === 'postgres' ? t('set.storageDb') : t('set.storageMem')}</span>
        </div>
      </div>
    </>
  );
}
