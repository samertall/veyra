import { get, list, put, uid } from './db';
import { audit } from './audit';
import { defaultPolicies, TEMPLATES, type Template } from './templates';
import { startRun } from './engine';
import type { Policies, Step, User, Workflow } from './types';

export function sanitizeSteps(raw: any): Step[] {
  if (!Array.isArray(raw)) return [];
  const types = ['http', 'set', 'condition', 'approval', 'extract', 'ai', 'notify', 'wait'];
  return raw.slice(0, 60).filter((s) => s && types.includes(s.type)).map((s, i) => ({
    id: String(s.id || `s${i + 1}`).slice(0, 24),
    type: s.type,
    name: String(s.name || s.type).slice(0, 120),
    config: s.config && typeof s.config === 'object' ? s.config : {},
    retries: Math.min(Math.max(Number(s.retries) || 0, 0), 3),
    onError: s.onError === 'continue' ? 'continue' : 'fail',
  }));
}

export function sanitizePolicies(p: Partial<Policies> | undefined): Policies {
  return {
    redactPII: !!(p?.redactPII ?? defaultPolicies.redactPII),
    requireApprovalForWrites: !!(p?.requireApprovalForWrites ?? defaultPolicies.requireApprovalForWrites),
    allowedHosts: String(p?.allowedHosts ?? '').slice(0, 500),
    maxSteps: Math.min(Math.max(Number(p?.maxSteps) || 50, 1), 200),
  };
}

export async function createWorkflow(ownerId: string, data: Partial<Workflow>): Promise<Workflow> {
  const now = Date.now();
  const wf: Workflow = {
    id: uid('w_'),
    ownerId,
    createdAt: now,
    updatedAt: now,
    name: String(data.name || 'Untitled workflow').slice(0, 120),
    description: String(data.description || '').slice(0, 600),
    industry: String(data.industry || 'general'),
    minutesPerRun: Math.min(Math.max(Number(data.minutesPerRun) || 10, 1), 10000),
    steps: sanitizeSteps(data.steps),
    policies: sanitizePolicies(data.policies),
    trigger: {
      token: uid('whk_') + uid(),
      schedule: data.trigger?.schedule === 'hourly' || data.trigger?.schedule === 'daily' ? data.trigger.schedule : 'off',
      sampleInput: data.trigger?.sampleInput && typeof data.trigger.sampleInput === 'object' ? data.trigger.sampleInput : {},
    },
  };
  await put('workflows', wf);
  await audit(ownerId, 'workflow.created', 'workflow', wf.id, wf.name);
  return wf;
}

export function fromTemplate(t: Template): Partial<Workflow> {
  return {
    name: t.name,
    description: t.description,
    industry: t.industry,
    minutesPerRun: t.minutesPerRun,
    steps: JSON.parse(JSON.stringify(t.steps)),
    policies: { ...defaultPolicies, ...t.policies },
    trigger: { token: '', schedule: 'off', sampleInput: t.sampleInput },
  };
}

/** Seeds a guest workspace with three real, already-executed workflows. */
export async function seedWorkspace(user: User) {
  const picks = ['invoice-po', 'claims-triage', 'patient-intake'].map((k) => TEMPLATES.find((t) => t.key === k)!);
  const alt: Record<string, Record<string, any>> = {
    'invoice-po': { invoiceAmount: 12300 },
    'claims-triage': { claimText: 'Claim CL-90412. Minor kitchen leak reported. Estimated loss: 1200 USD.' },
    'patient-intake': { referral: 'Routine referral for Ana Lopez, email ana@example.com. Priority: routine. Reason: annual review.' },
  };
  const wfs = [];
  for (const t of picks) wfs.push(await createWorkflow(user.id, fromTemplate(t)));
  // Sequential on purpose: keeps the audit chain ordered and the demo deterministic.
  for (let i = 0; i < wfs.length; i++) {
    const t = picks[i];
    await startRun(wfs[i], { ...t.sampleInput, ...alt[t.key] }, { trigger: 'seed' });
    await startRun(wfs[i], t.sampleInput, { trigger: 'seed' });
  }
}

export async function ownedWorkflow(id: string, ownerId: string) {
  const wf = await get<Workflow>('workflows', id);
  return wf && wf.ownerId === ownerId ? wf : null;
}

export const allWorkflows = (ownerId: string) => list<Workflow>('workflows', ownerId);
