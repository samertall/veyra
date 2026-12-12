import { body, err, json, withUser } from '@/lib/api';
import { ownedWorkflow, sanitizePolicies, sanitizeSteps } from '@/lib/workflows';
import { put, remove, list } from '@/lib/db';
import { audit } from '@/lib/audit';
import { riskScore } from '@/lib/insights';
import type { Run } from '@/lib/types';

type Ctx = { params: Promise<{ id: string }> };

export const GET = (_: Request, { params }: Ctx) =>
  withUser(async (u) => {
    const wf = await ownedWorkflow((await params).id, u.id);
    if (!wf) return err('not_found', 404);
    const runs = (await list<Run>('runs', u.id, 200)).filter((r) => r.workflowId === wf.id).slice(0, 15);
    return json({ workflow: wf, risk: riskScore(wf), runs });
  });

export const PUT = (req: Request, { params }: Ctx) =>
  withUser(async (u) => {
    const wf = await ownedWorkflow((await params).id, u.id);
    if (!wf) return err('not_found', 404);
    const b = await body(req);
    if (b.name !== undefined) wf.name = String(b.name).slice(0, 120) || wf.name;
    if (b.description !== undefined) wf.description = String(b.description).slice(0, 600);
    if (b.industry !== undefined) wf.industry = String(b.industry).slice(0, 40);
    if (b.minutesPerRun !== undefined) wf.minutesPerRun = Math.min(Math.max(Number(b.minutesPerRun) || 1, 1), 10000);
    if (b.steps !== undefined) wf.steps = sanitizeSteps(b.steps);
    if (b.policies !== undefined) wf.policies = sanitizePolicies(b.policies);
    if (b.trigger?.schedule !== undefined) wf.trigger.schedule = ['hourly', 'daily'].includes(b.trigger.schedule) ? b.trigger.schedule : 'off';
    if (b.trigger?.sampleInput !== undefined && typeof b.trigger.sampleInput === 'object') wf.trigger.sampleInput = b.trigger.sampleInput;
    wf.updatedAt = Date.now();
    await put('workflows', wf);
    await audit(u.id, 'workflow.updated', 'workflow', wf.id, wf.name);
    return json({ workflow: wf, risk: riskScore(wf) });
  });

export const DELETE = (_: Request, { params }: Ctx) =>
  withUser(async (u) => {
    const wf = await ownedWorkflow((await params).id, u.id);
    if (!wf) return err('not_found', 404);
    await remove('workflows', wf.id);
    await audit(u.id, 'workflow.deleted', 'workflow', wf.id, wf.name);
    return json({ ok: true });
  });
