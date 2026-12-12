import { body, err, json, withUser } from '@/lib/api';
import { generateSteps } from '@/lib/generate';
import { createWorkflow } from '@/lib/workflows';

export const maxDuration = 60;

export const POST = (req: Request) =>
  withUser(async (u) => {
    const b = await body(req);
    const text = String(b.description || '').trim().slice(0, 3000);
    if (text.length < 8) return err('too_short');
    const { steps, engine } = await generateSteps(text);
    const name = String(b.name || text.split(/[.\n]/)[0]).slice(0, 70);
    const wf = await createWorkflow(u.id, {
      name, description: text.slice(0, 600), steps,
      policies: { redactPII: true, requireApprovalForWrites: true, allowedHosts: '', maxSteps: 50 },
      trigger: { token: '', schedule: 'off', sampleInput: { amount: 1000, value: 1, text: 'Example 42' } },
    });
    return json({ workflow: wf, engine }, 201);
  });
