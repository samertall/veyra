'use client';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useI18n } from '@/i18n';
import { StatusBadge, api, fmtDur, fmtTime } from '@/components/ui';

const TYPES = ['http', 'set', 'condition', 'approval', 'extract', 'ai', 'notify', 'wait'] as const;
const DEFAULTS: Record<string, any> = {
  http: { method: 'GET', url: 'https://', headers: '', body: '', mock: '' },
  set: { values: '{\n  "key": "{{input.value}}"\n}' },
  condition: { expr: '{{input.amount}} > 500', onTrue: 'continue', onFalse: 'continue' },
  approval: { message: '' },
  extract: { source: '{{input.text}}', fields: 'name=regex' },
  ai: { prompt: '', outputVar: 'result' },
  notify: { message: '', webhookUrl: '' },
  wait: { seconds: 1 },
};
const asText = (v: any) => (v === undefined || v === null ? '' : typeof v === 'string' ? v : JSON.stringify(v, null, 2));

export default function Editor() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { t, locale } = useI18n();
  const [wf, setWf] = useState<any>(null);
  const [risk, setRisk] = useState<any>(null);
  const [runs, setRuns] = useState<any[]>([]);
  const [input, setInput] = useState('{}');
  const [open, setOpen] = useState<number | null>(0);
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const [origin, setOrigin] = useState('');

  useEffect(() => {
    setOrigin(window.location.origin);
    api(`/api/workflows/${id}`).then((d) => {
      setWf(d.workflow); setRisk(d.risk); setRuns(d.runs);
      setInput(JSON.stringify(d.workflow.trigger.sampleInput || {}, null, 2));
    }).catch(() => router.replace('/app/workflows'));
  }, [id, router]);

  if (!wf) return <p className="muted">{t('c.loading')}</p>;

  const flash = (m: string) => { setMsg(m); setTimeout(() => setMsg(''), 1800); };
  const patch = (p: any) => setWf({ ...wf, ...p });
  const setStep = (i: number, p: any) => patch({ steps: wf.steps.map((s: any, j: number) => (j === i ? { ...s, ...p } : s)) });
  const setCfg = (i: number, k: string, v: any) => setStep(i, { config: { ...wf.steps[i].config, [k]: v } });
  const move = (i: number, d: number) => {
    const a = [...wf.steps]; const j = i + d;
    if (j < 0 || j >= a.length) return;
    [a[i], a[j]] = [a[j], a[i]]; patch({ steps: a }); setOpen(j);
  };
  const addStep = (type: string) => {
    let n = wf.steps.length + 1;
    while (wf.steps.some((s: any) => s.id === `s${n}`)) n++;
    patch({ steps: [...wf.steps, { id: `s${n}`, type, name: t(`st.${type}`), config: { ...DEFAULTS[type] }, retries: type === 'http' ? 2 : 0, onError: 'fail' }] });
    setOpen(wf.steps.length);
  };

  function parsedInput() {
    try { return JSON.parse(input || '{}'); } catch { return null; }
  }

  async function save() {
    const parsed = parsedInput();
    if (parsed === null) { flash(t('wf.badJson')); return false; }
    const d = await api(`/api/workflows/${id}`, {
      method: 'PUT',
      body: { name: wf.name, description: wf.description, minutesPerRun: wf.minutesPerRun, steps: wf.steps, policies: wf.policies, trigger: { schedule: wf.trigger.schedule, sampleInput: parsed } },
    });
    setWf(d.workflow); setRisk(d.risk);
    flash(t('c.saved'));
    return true;
  }

  async function run(dry: boolean) {
    const parsed = parsedInput();
    if (parsed === null) return flash(t('wf.badJson'));
    setBusy(true);
    try {
      if (!(await save())) return;
      const d = await api(`/api/workflows/${id}/run`, { body: { input: parsed, dry } });
      router.push(`/app/runs/${d.run.id}`);
    } catch (e: any) { flash(e.message); } finally { setBusy(false); }
  }

  async function del() {
    if (!confirm(t('c.confirm'))) return;
    await api(`/api/workflows/${id}`, { method: 'DELETE' });
    router.push('/app/workflows');
  }

  const hook = `${origin}/api/hooks/${wf.trigger.token}`;
  const curl = `curl -X POST ${hook} \\\n  -H "content-type: application/json" \\\n  -d '${JSON.stringify(parsedInput() ?? {})}'`;
  const riskColor = risk?.level === 'high' ? 'var(--bad)' : risk?.level === 'med' ? 'var(--warn)' : 'var(--ok)';

  return (
    <>
      <div className="page-head">
        <div className="row"><Link href="/app/workflows" className="btn ghost sm">← {t('c.back')}</Link><h1>{wf.name}</h1></div>
        <div className="row">
          <button className="btn" disabled={busy} onClick={() => run(true)}>{t('c.dry')}</button>
          <button className="btn primary" disabled={busy} onClick={() => run(false)}>▶ {t('c.run')}</button>
          <button className="btn" onClick={save}>{t('c.save')}</button>
        </div>
      </div>

      <div className="editor-grid">
        <div className="stack">
          <div className="card stack">
            <div className="two">
              <label className="field">{t('wf.name')}<input value={wf.name} onChange={(e) => patch({ name: e.target.value })} /></label>
              <label className="field">{t('wf.minutes')}<input type="number" min={1} value={wf.minutesPerRun} onChange={(e) => patch({ minutesPerRun: Number(e.target.value) })} /></label>
            </div>
            <label className="field">{t('wf.desc')}<textarea style={{ minHeight: 60 }} value={wf.description} onChange={(e) => patch({ description: e.target.value })} /></label>
          </div>

          <div className="stack">
            <h2 className="sec" style={{ marginBottom: 0 }}>{t('wf.stepsTitle')}</h2>
            {wf.steps.map((s: any, i: number) => (
              <div className="step-card" key={s.id + i}>
                <div className="step-head">
                  <span className="step-idx">{i + 1}</span>
                  <button className="btn ghost sm" style={{ flex: 1, justifyContent: 'flex-start' }} onClick={() => setOpen(open === i ? null : i)}>
                    <span className="badge info">{t(`st.${s.type}`)}</span><b>{s.name}</b><span className="muted mono">{s.id}</span>
                  </button>
                  <button className="btn ghost sm" aria-label="up" onClick={() => move(i, -1)}>↑</button>
                  <button className="btn ghost sm" aria-label="down" onClick={() => move(i, 1)}>↓</button>
                  <button className="btn ghost sm danger" aria-label={t('c.delete')} onClick={() => patch({ steps: wf.steps.filter((_: any, j: number) => j !== i) })}>✕</button>
                </div>
                {open === i && (
                  <div className="step-body">
                    <label className="field">{t('f.name')}<input value={s.name} onChange={(e) => setStep(i, { name: e.target.value })} /></label>
                    <StepFields s={s} i={i} setCfg={setCfg} steps={wf.steps} t={t} />
                    <div className="two">
                      <label className="field">{t('f.retries')}<select value={s.retries || 0} onChange={(e) => setStep(i, { retries: Number(e.target.value) })}>{[0, 1, 2, 3].map((n) => <option key={n}>{n}</option>)}</select></label>
                      <label className="field">{t('f.onError')}<select value={s.onError || 'fail'} onChange={(e) => setStep(i, { onError: e.target.value })}><option value="fail">{t('f.fail')}</option><option value="continue">{t('f.continue')}</option></select></label>
                    </div>
                  </div>
                )}
              </div>
            ))}
            <div className="row">
              <span className="muted">{t('wf.addStep')}:</span>
              {TYPES.map((ty) => (<button key={ty} className="btn sm" onClick={() => addStep(ty)}>+ {t(`st.${ty}`)}</button>))}
            </div>
          </div>
        </div>

        <div className="stack">
          <div className="card stack">
            <h2 className="sec" style={{ marginBottom: 0 }}>{t('wf.risk')}</h2>
            <div className="row between"><b style={{ fontSize: 26 }}>{risk?.score ?? 0}<span className="muted" style={{ fontSize: 14 }}>/100</span></b><span className="badge" style={{ color: riskColor }}>{t(`wf.risk.${risk?.level || 'low'}`)}</span></div>
            <div className="risk-meter"><i style={{ width: `${risk?.score || 0}%`, background: riskColor }} /></div>
            {(risk?.factors || []).map((f: any) => (<div key={f.id} className="row between" style={{ fontSize: 13.5 }}><span>{t(`risk.${f.id}`)}</span><span className="muted">+{f.points}</span></div>))}
          </div>

          <div className="card stack">
            <label className="field">{t('wf.input')}<textarea className="mono" style={{ minHeight: 120 }} value={input} onChange={(e) => setInput(e.target.value)} /></label>
          </div>

          <div className="card stack">
            <h2 className="sec" style={{ marginBottom: 0 }}>{t('wf.policies')}</h2>
            <label className="check"><input type="checkbox" checked={wf.policies.redactPII} onChange={(e) => patch({ policies: { ...wf.policies, redactPII: e.target.checked } })} />{t('wf.pol.redact')}</label>
            <label className="check"><input type="checkbox" checked={wf.policies.requireApprovalForWrites} onChange={(e) => patch({ policies: { ...wf.policies, requireApprovalForWrites: e.target.checked } })} />{t('wf.pol.writes')}</label>
            <label className="field">{t('wf.pol.hosts')}<input className="mono" placeholder="api.example.com, httpbin.org" value={wf.policies.allowedHosts} onChange={(e) => patch({ policies: { ...wf.policies, allowedHosts: e.target.value } })} /></label>
            <label className="field">{t('wf.pol.max')}<input type="number" min={1} max={200} value={wf.policies.maxSteps} onChange={(e) => patch({ policies: { ...wf.policies, maxSteps: Number(e.target.value) } })} /></label>
          </div>

          <div className="card stack">
            <h2 className="sec" style={{ marginBottom: 0 }}>{t('wf.schedule')}</h2>
            <select value={wf.trigger.schedule} onChange={(e) => patch({ trigger: { ...wf.trigger, schedule: e.target.value } })}>
              {['off', 'hourly', 'daily'].map((s) => <option key={s} value={s}>{t(`wf.sched.${s}`)}</option>)}
            </select>
            <h2 className="sec" style={{ margin: '8px 0 0' }}>{t('wf.webhook')}</h2>
            <p className="muted" style={{ fontSize: 13 }}>{t('wf.webhook.d')}</p>
            <div className="copy-box"><code>{hook}</code><button className="btn sm" onClick={() => { navigator.clipboard?.writeText(curl); flash(t('c.copied')); }}>{t('c.copy')}</button></div>
          </div>

          <div className="card stack">
            <h2 className="sec" style={{ marginBottom: 0 }}>{t('wf.recent')}</h2>
            {runs.length === 0 ? <p className="muted">{t('c.empty')}</p> : runs.map((r) => (
              <Link key={r.id} href={`/app/runs/${r.id}`} className="row between" style={{ fontSize: 13.5 }}>
                <span className="muted">{fmtTime(r.createdAt, locale)}</span>
                <span className="row">{r.dry && <span className="badge">{t('runs.dry')}</span>}<span className="muted">{fmtDur(r.durationMs)}</span><StatusBadge status={r.status} /></span>
              </Link>
            ))}
          </div>

          <button className="btn danger" onClick={del}>{t('c.delete')}</button>
        </div>
      </div>
      {msg && <div className="toast" role="status">{msg}</div>}
    </>
  );
}

function StepFields({ s, i, setCfg, steps, t }: { s: any; i: number; setCfg: (i: number, k: string, v: any) => void; steps: any[]; t: (k: string) => string }) {
  const c = s.config || {};
  const set = (k: string) => (e: any) => setCfg(i, k, e.target.value);
  const gotoOpts = (
    <>
      <option value="continue">{t('f.continue')}</option>
      <option value="stop">{t('f.stop')}</option>
      {steps.filter((x) => x.id !== s.id).map((x) => (<option key={x.id} value={x.id}>{t('f.goto')} {x.id} · {x.name}</option>))}
    </>
  );
  switch (s.type) {
    case 'http':
      return (<>
        <div className="two">
          <label className="field">{t('f.method')}<select value={c.method || 'GET'} onChange={set('method')}>{['GET', 'POST', 'PUT', 'PATCH', 'DELETE'].map((m) => <option key={m}>{m}</option>)}</select></label>
          <label className="field">{t('f.url')}<input className="mono" value={c.url || ''} onChange={set('url')} /></label>
        </div>
        <label className="field">{t('f.headers')}<textarea className="mono" style={{ minHeight: 56 }} value={asText(c.headers)} onChange={set('headers')} /></label>
        <label className="field">{t('f.body')}<textarea className="mono" style={{ minHeight: 56 }} value={asText(c.body)} onChange={set('body')} /></label>
        <label className="field">{t('f.mock')}<textarea className="mono" style={{ minHeight: 56 }} value={asText(c.mock)} onChange={set('mock')} /></label>
      </>);
    case 'set':
      return <label className="field">{t('f.values')}<textarea className="mono" value={asText(c.values)} onChange={set('values')} /></label>;
    case 'condition':
      return (<>
        <label className="field">{t('f.expr')}<input className="mono" value={c.expr || ''} onChange={set('expr')} /></label>
        <div className="two">
          <label className="field">{t('f.onTrue')}<select value={c.onTrue || 'continue'} onChange={set('onTrue')}>{gotoOpts}</select></label>
          <label className="field">{t('f.onFalse')}<select value={c.onFalse || 'continue'} onChange={set('onFalse')}>{gotoOpts}</select></label>
        </div>
      </>);
    case 'approval':
      return <label className="field">{t('f.message')}<textarea style={{ minHeight: 60 }} value={c.message || ''} onChange={set('message')} /></label>;
    case 'extract':
      return (<>
        <label className="field">{t('f.source')}<input className="mono" value={c.source || ''} onChange={set('source')} /></label>
        <label className="field">{t('f.fields')}<textarea className="mono" value={c.fields || ''} onChange={set('fields')} /></label>
      </>);
    case 'ai':
      return (<>
        <label className="field">{t('f.prompt')}<textarea value={c.prompt || ''} onChange={set('prompt')} /></label>
        <label className="field">{t('f.outVar')}<input className="mono" value={c.outputVar || ''} onChange={set('outputVar')} /></label>
      </>);
    case 'notify':
      return (<>
        <label className="field">{t('f.message')}<textarea style={{ minHeight: 60 }} value={c.message || ''} onChange={set('message')} /></label>
        <label className="field">{t('f.webhookUrl')}<input className="mono" value={c.webhookUrl || ''} onChange={set('webhookUrl')} /></label>
      </>);
    case 'wait':
      return <label className="field">{t('f.seconds')}<input type="number" min={0} max={5} value={c.seconds ?? 1} onChange={set('seconds')} /></label>;
  }
  return null;
}
