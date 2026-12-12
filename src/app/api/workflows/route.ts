import { body, json, withUser } from '@/lib/api';
import { createWorkflow, allWorkflows, fromTemplate } from '@/lib/workflows';
import { riskScore } from '@/lib/insights';
import { TEMPLATES } from '@/lib/templates';

export const GET = () =>
  withUser(async (u) => {
    const wfs = await allWorkflows(u.id);
    return json({ workflows: wfs.map((w) => ({ ...w, risk: riskScore(w) })) });
  });

export const POST = (req: Request) =>
  withUser(async (u) => {
    const b = await body(req);
    const tpl = b.template ? TEMPLATES.find((t) => t.key === b.template) : null;
    const wf = await createWorkflow(u.id, tpl ? fromTemplate(tpl) : b);
    return json({ workflow: wf }, 201);
  });
