import dns from 'node:dns/promises';
import net from 'node:net';
import { get, put, uid } from './db';
import { audit } from './audit';
import { askClaude, aiEnabled } from './ai';
import type { Approval, LogEntry, Run, Step, Workflow } from './types';

/* ---------- helpers ---------- */

const PII: [RegExp, string][] = [
  [/[\w.+-]+@[\w-]+\.[\w.-]+/g, '[email]'],
  [/\b(?:\d[ -]?){13,19}\b/g, '[card]'],
  [/\b\d{3}-\d{2}-\d{4}\b/g, '[ssn]'],
  [/\+\d[\d\s().-]{7,}\d/g, '[phone]'],
  [/\(\d{3}\)\s?\d{3}[-\s]?\d{4}/g, '[phone]'],
  [/\b\d{3}[-.\s]\d{3}[-.\s]\d{4}\b/g, '[phone]'],
];

export function redact(v: any, depth = 0): any {
  if (depth > 6) return v;
  if (typeof v === 'string') return PII.reduce((s, [re, to]) => s.replace(re, to), v);
  if (Array.isArray(v)) return v.map((x) => redact(x, depth + 1));
  if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, redact(x, depth + 1)]));
  return v;
}

function clip(v: any, max = 3000) {
  if (v === undefined) return v;
  const s = typeof v === 'string' ? v : JSON.stringify(v);
  if (s.length <= max) return v;
  return s.slice(0, max) + '…[truncated]';
}

function getPath(obj: any, path: string): any {
  return path.split('.').reduce((o, k) => (o == null ? undefined : o[k]), obj);
}

function lookup(ctx: any, path: string) {
  path = path.trim();
  const root = path.split('.')[0];
  if (root in ctx) return getPath(ctx, path);
  const v = getPath(ctx.vars, path);
  return v !== undefined ? v : getPath(ctx.input, path);
}

export function render(tpl: any, ctx: any): any {
  if (typeof tpl !== 'string') {
    if (Array.isArray(tpl)) return tpl.map((x) => render(x, ctx));
    if (tpl && typeof tpl === 'object') return Object.fromEntries(Object.entries(tpl).map(([k, v]) => [k, render(v, ctx)]));
    return tpl;
  }
  const whole = tpl.match(/^\s*\{\{([^}]+)\}\}\s*$/);
  if (whole) return lookup(ctx, whole[1]) ?? '';
  return tpl.replace(/\{\{([^}]+)\}\}/g, (_, p) => {
    const v = lookup(ctx, p);
    return v === undefined || v === null ? '' : typeof v === 'object' ? JSON.stringify(v) : String(v);
  });
}

/** Numbers and + - * / % ( ) only; anything else is not arithmetic. */
function calc(s: string): number {
  const x = s.trim();
  if (!x || !/^[\d\s.+\-*/%()]+$/.test(x)) return NaN;
  try {
    const v = Function(`"use strict"; return (${x});`)();
    return typeof v === 'number' && isFinite(v) ? v : NaN;
  } catch {
    return NaN;
  }
}

function evalCondition(expr: string): boolean {
  const m = String(expr).match(/^\s*(.+?)\s*(>=|<=|==|!=|>|<|contains)\s*(.+?)\s*$/i);
  if (!m) {
    const s = String(expr).trim().toLowerCase();
    return !!s && !['false', '0', 'null', 'undefined', 'no'].includes(s);
  }
  const [, l, op, r] = m;
  const ln = calc(l), rn = calc(r);
  const num = l.trim() !== '' && r.trim() !== '' && !isNaN(ln) && !isNaN(rn);
  const a: any = num ? ln : l.trim().toLowerCase();
  const b: any = num ? rn : r.trim().toLowerCase();
  switch (op.toLowerCase()) {
    case '>': return a > b;
    case '<': return a < b;
    case '>=': return a >= b;
    case '<=': return a <= b;
    case '==': return a === b;
    case '!=': return a !== b;
    case 'contains': return String(a).includes(String(b));
  }
  return false;
}

function isPrivateIp(ip: string) {
  if (net.isIPv4(ip)) {
    const [a, b] = ip.split('.').map(Number);
    return a === 10 || a === 127 || a === 0 || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) || (a === 100 && b >= 64 && b <= 127);
  }
  const l = ip.toLowerCase();
  return l === '::1' || l === '::' || l.startsWith('fc') || l.startsWith('fd') || l.startsWith('fe80') || l.startsWith('::ffff:');
}

/** Egress guard: http(s) only, optional allowlist, and never private/internal addresses (SSRF protection). */
async function guardUrl(raw: string, allowed: string) {
  let url: URL;
  try { url = new URL(raw); } catch { throw new Error(`Invalid URL: ${raw}`); }
  if (!/^https?:$/.test(url.protocol)) throw new Error('Only http(s) URLs are allowed');
  const list = allowed.split(/[\s,]+/).filter(Boolean);
  if (list.length && !list.some((h) => url.hostname === h || url.hostname.endsWith('.' + h)))
    throw new Error(`Host "${url.hostname}" is not in the allowlist`);
  const addrs = await dns.lookup(url.hostname, { all: true });
  if (addrs.some((a) => isPrivateIp(a.address))) throw new Error('Blocked: address resolves to a private network');
  return url;
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/* ---------- step runners ---------- */

interface StepResult {
  output?: any;
  next?: number | 'stop';
  pause?: { message: string; resumeAt: number; grant?: string };
}

async function runStep(s: Step, run: Run, wf: Workflow, idx: number): Promise<StepResult> {
  const ctx = { input: run.input, vars: run.vars, steps: run.stepOut };
  const c = s.config || {};
  switch (s.type) {
    case 'set': {
      const vals = render(typeof c.values === 'string' ? JSON.parse(c.values || '{}') : c.values || {}, ctx);
      Object.assign(run.vars, vals);
      return { output: vals };
    }
    case 'extract': {
      const text = String(render(c.source ?? '', ctx));
      const out: Record<string, any> = {};
      for (const line of String(c.fields || '').split('\n')) {
        const i = line.indexOf('=');
        if (i < 1) continue;
        const name = line.slice(0, i).trim();
        try {
          const m = text.match(new RegExp(line.slice(i + 1).trim(), 'i'));
          out[name] = m ? (m[1] ?? m[0]) : null;
        } catch { out[name] = null; }
      }
      Object.assign(run.vars, out);
      return { output: out };
    }
    case 'condition': {
      const expr = String(render(c.expr ?? '', ctx));
      const result = evalCondition(expr);
      const target = result ? c.onTrue || 'continue' : c.onFalse || 'continue';
      let next: StepResult['next'];
      if (target === 'stop') next = 'stop';
      else if (target !== 'continue') {
        const at = wf.steps.findIndex((x) => x.id === target);
        if (at >= 0) next = at;
      }
      return { output: { expr, result, goes: target }, next };
    }
    case 'http': {
      const method = String(c.method || 'GET').toUpperCase();
      if (wf.policies.requireApprovalForWrites && method !== 'GET' && !run.dry && !run.approvedSteps.includes(s.id)) {
        return { pause: { message: `${method} ${render(c.url, ctx)}`, resumeAt: idx, grant: s.id } };
      }
      const url = String(render(c.url ?? '', ctx));
      if (run.dry) {
        const body = c.mock ? (typeof c.mock === 'string' ? safeJson(c.mock) : c.mock) : {};
        run.stepOut[s.id] = { status: 200, body, simulated: true };
        return { output: { simulated: true, method, url, body } };
      }
      const u = await guardUrl(url, wf.policies.allowedHosts || '');
      const headers = render(typeof c.headers === 'string' ? safeJson(c.headers) : c.headers || {}, ctx);
      const ctl = new AbortController();
      const timer = setTimeout(() => ctl.abort(), 8000);
      try {
        const res = await fetch(u, {
          method,
          headers: { 'user-agent': 'Veyra/1.0', ...headers },
          body: method === 'GET' || method === 'HEAD' ? undefined : String(render(c.body ?? '', ctx)),
          redirect: 'manual',
          signal: ctl.signal,
        });
        const text = (await res.text()).slice(0, 200_000);
        const body = safeJson(text, text);
        run.stepOut[s.id] = { status: res.status, body };
        if (res.status >= 400) throw new Error(`HTTP ${res.status}`);
        return { output: { status: res.status, body: clip(body) } };
      } finally {
        clearTimeout(timer);
      }
    }
    case 'ai': {
      const prompt = String(render(c.prompt ?? '', ctx));
      const name = c.outputVar || 'ai';
      if (run.dry || !aiEnabled()) {
        const text = `[simulated] ${prompt.slice(0, 160)}`;
        run.vars[name] = text;
        run.stepOut[s.id] = { text, simulated: true };
        return { output: { simulated: true, text } };
      }
      const text = await askClaude(prompt, 'You are a precise business-process assistant. Answer concisely.');
      run.vars[name] = text;
      run.stepOut[s.id] = { text };
      return { output: { text: clip(text) } };
    }
    case 'notify': {
      const message = String(render(c.message ?? '', ctx));
      if (c.webhookUrl && !run.dry) {
        const u = await guardUrl(String(render(c.webhookUrl, ctx)), wf.policies.allowedHosts || '');
        const res = await fetch(u, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ text: message, workflow: wf.name }),
          redirect: 'manual',
          signal: AbortSignal.timeout(8000),
        });
        return { output: { delivered: res.ok, status: res.status, message } };
      }
      return { output: { delivered: false, logged: true, message } };
    }
    case 'wait': {
      const sec = Math.min(Math.max(Number(c.seconds) || 0, 0), 5);
      if (!run.dry) await sleep(sec * 1000);
      return { output: { waited: run.dry ? 0 : sec } };
    }
    case 'approval': {
      const message = String(render(c.message ?? 'Approval required', ctx));
      if (run.dry) return { output: { simulated: true, autoApproved: true, message } };
      return { pause: { message, resumeAt: idx + 1 } };
    }
  }
  throw new Error(`Unknown step type: ${(s as Step).type}`);
}

function safeJson(t: string, fallback: any = {}) {
  try { return JSON.parse(t); } catch { return fallback; }
}

/* ---------- run lifecycle ---------- */

export async function startRun(wf: Workflow, input: Record<string, any>, opts: { dry?: boolean; trigger?: Run['trigger'] } = {}) {
  const now = Date.now();
  const run: Run = {
    id: uid('r_'),
    ownerId: wf.ownerId,
    createdAt: now,
    workflowId: wf.id,
    workflowName: wf.name,
    status: 'running',
    dry: !!opts.dry,
    trigger: opts.trigger || 'manual',
    input,
    vars: {},
    stepOut: {},
    cursor: 0,
    executed: 0,
    approvedSteps: [],
    logs: [],
    startedAt: now,
    minutesSaved: 0,
  };
  await audit(wf.ownerId, run.dry ? 'run.dry' : 'run.start', 'run', run.id, `${wf.name} via ${run.trigger}`);
  return execute(run, wf);
}

function pushLog(run: Run, wf: Workflow, e: Omit<LogEntry, 't'>) {
  const entry: LogEntry = { t: Date.now(), ...e };
  if (entry.output !== undefined) entry.output = clip(wf.policies.redactPII ? redact(entry.output) : entry.output);
  if (entry.error && wf.policies.redactPII) entry.error = redact(entry.error);
  run.logs.push(entry);
}

export async function execute(run: Run, wf: Workflow): Promise<Run> {
  const max = Math.min(Math.max(wf.policies.maxSteps || 50, 1), 200);
  run.status = 'running';
  try {
    while (run.cursor < wf.steps.length) {
      if (run.executed++ >= max) throw new Error(`Run exceeded the ${max}-step safety limit`);
      const idx = run.cursor;
      const s = wf.steps[idx];
      const t0 = Date.now();
      const attempts = 1 + Math.min(Math.max(s.retries || 0, 0), 3);
      let result: StepResult | null = null;
      let lastErr = '';
      for (let a = 1; a <= attempts; a++) {
        try {
          result = await runStep(s, run, wf, idx);
          lastErr = '';
          break;
        } catch (e: any) {
          lastErr = e?.message || String(e);
          if (a < attempts) await sleep(300 * a);
        }
      }
      if (!result) {
        pushLog(run, wf, { stepId: s.id, stepName: s.name, type: s.type, status: 'error', ms: Date.now() - t0, error: lastErr });
        if (s.onError === 'continue') {
          run.cursor = idx + 1;
          continue;
        }
        throw new Error(`${s.name}: ${lastErr}`);
      }
      if (result.pause) {
        const ap: Approval = {
          id: uid('ap_'),
          ownerId: run.ownerId,
          createdAt: Date.now(),
          runId: run.id,
          workflowName: wf.name,
          stepName: s.name,
          message: wf.policies.redactPII ? redact(result.pause.message) : result.pause.message,
          resumeAt: result.pause.resumeAt,
          grant: result.pause.grant,
          status: 'pending',
          context: clip(wf.policies.redactPII ? redact({ input: run.input, vars: run.vars }) : { input: run.input, vars: run.vars }, 2000),
        };
        await put('approvals', ap);
        run.pendingApprovalId = ap.id;
        run.status = 'waiting';
        pushLog(run, wf, { stepId: s.id, stepName: s.name, type: s.type, status: 'waiting', ms: Date.now() - t0, output: { message: ap.message } });
        await audit(run.ownerId, 'approval.requested', 'approval', ap.id, `${wf.name} → ${s.name}`);
        await put('runs', run);
        return run;
      }
      pushLog(run, wf, { stepId: s.id, stepName: s.name, type: s.type, status: 'ok', ms: Date.now() - t0, output: result.output });
      if (result.next === 'stop') {
        run.cursor = wf.steps.length;
      } else if (typeof result.next === 'number') {
        run.cursor = result.next;
      } else run.cursor = idx + 1;
    }
    run.status = 'completed';
    run.minutesSaved = run.dry ? 0 : wf.minutesPerRun;
  } catch (e: any) {
    run.status = 'failed';
    pushLog(run, wf, { stepId: '-', stepName: 'run', type: 'run', status: 'error', ms: 0, error: e?.message || String(e) });
  }
  run.endedAt = Date.now();
  run.durationMs = run.endedAt - run.startedAt;
  run.pendingApprovalId = undefined;
  await put('runs', run);
  await audit(run.ownerId, `run.${run.status}`, 'run', run.id, `${wf.name} in ${run.durationMs}ms`);
  return run;
}

export async function decideApproval(ap: Approval, approve: boolean, comment: string, who: string) {
  const run = await get<Run>('runs', ap.runId);
  const wf = run ? await get<Workflow>('workflows', run.workflowId) : null;
  ap.status = approve ? 'approved' : 'rejected';
  ap.decidedAt = Date.now();
  ap.comment = comment.slice(0, 500);
  await put('approvals', ap);
  await audit(ap.ownerId, approve ? 'approval.approved' : 'approval.rejected', 'approval', ap.id, `${who}: ${comment}`.slice(0, 300));
  if (!run || !wf) return run;
  pushLog(run, wf, { stepId: '-', stepName: ap.stepName, type: 'approval', status: 'info', ms: 0, output: { decision: ap.status, comment: ap.comment } });
  if (!approve) {
    run.status = 'rejected';
    run.endedAt = Date.now();
    run.durationMs = run.endedAt - run.startedAt;
    run.pendingApprovalId = undefined;
    await put('runs', run);
    await audit(ap.ownerId, 'run.rejected', 'run', run.id, wf.name);
    return run;
  }
  if (ap.grant) run.approvedSteps.push(ap.grant);
  run.cursor = ap.resumeAt;
  run.pendingApprovalId = undefined;
  return execute(run, wf);
}
