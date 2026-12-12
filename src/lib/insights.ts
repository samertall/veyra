import type { Run, Workflow } from './types';

export interface RiskFactor { id: string; points: number }

/** 0–100 operational risk score with explainable factors (higher = riskier). */
export function riskScore(wf: Pick<Workflow, 'steps' | 'policies'>) {
  const f: RiskFactor[] = [];
  const steps = wf.steps;
  const hasApproval = steps.some((s) => s.type === 'approval');
  const writes = steps.filter((s) => s.type === 'http' && String(s.config.method || 'GET').toUpperCase() !== 'GET').length;
  const aiSteps = steps.filter((s) => s.type === 'ai').length;
  const hasHttp = steps.some((s) => s.type === 'http' || s.type === 'notify');
  if (writes) f.push({ id: 'writes', points: Math.min(writes * 15, 30) });
  if (writes && !hasApproval && !wf.policies.requireApprovalForWrites) f.push({ id: 'noGate', points: 25 });
  if (hasHttp && !wf.policies.allowedHosts.trim()) f.push({ id: 'openEgress', points: 12 });
  if ((aiSteps || hasHttp) && !wf.policies.redactPII) f.push({ id: 'noRedact', points: 10 });
  if (aiSteps && !hasApproval) f.push({ id: 'aiNoReview', points: 15 });
  if (steps.some((s) => s.type === 'http') && !steps.some((s) => (s.retries || 0) > 0 || s.onError === 'continue')) f.push({ id: 'noRetry', points: 6 });
  if (!steps.length) f.push({ id: 'empty', points: 0 });
  const score = Math.min(100, f.reduce((a, x) => a + x.points, 0));
  return { score, level: score < 25 ? 'low' : score < 55 ? 'med' : 'high', factors: f.filter((x) => x.points > 0) };
}

export interface DriftAlert { workflowId: string; name: string; kind: 'slow' | 'failing'; baseline: number; recent: number }

/** Compares recent behaviour with the workflow's own baseline to catch silent degradation. */
export function detectDrift(workflows: Workflow[], runs: Run[]): DriftAlert[] {
  const alerts: DriftAlert[] = [];
  for (const wf of workflows) {
    const mine = runs.filter((r) => r.workflowId === wf.id && !r.dry && r.status !== 'waiting').sort((a, b) => b.createdAt - a.createdAt);
    if (mine.length < 5) continue;
    const recent = mine.slice(0, 3);
    const base = mine.slice(3).filter((r) => r.status === 'completed' && r.durationMs != null);
    const failRecent = recent.filter((r) => r.status === 'failed').length / recent.length;
    if (failRecent >= 0.66) {
      alerts.push({ workflowId: wf.id, name: wf.name, kind: 'failing', baseline: 0, recent: Math.round(failRecent * 100) });
      continue;
    }
    if (base.length >= 2) {
      const avg = (a: Run[]) => a.reduce((x, r) => x + (r.durationMs || 0), 0) / a.length;
      const b = avg(base);
      const r = avg(recent.filter((x) => x.durationMs != null));
      if (r > b * 1.6 + 300) alerts.push({ workflowId: wf.id, name: wf.name, kind: 'slow', baseline: Math.round(b), recent: Math.round(r) });
    }
  }
  return alerts;
}
