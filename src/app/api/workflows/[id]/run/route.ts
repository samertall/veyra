import { body, err, json, withUser } from '@/lib/api';
import { ownedWorkflow } from '@/lib/workflows';
import { startRun } from '@/lib/engine';

export const maxDuration = 60;

export const POST = (req: Request, { params }: { params: Promise<{ id: string }> }) =>
  withUser(async (u) => {
    const wf = await ownedWorkflow((await params).id, u.id);
    if (!wf) return err('not_found', 404);
    const b = await body(req);
    const input = b.input && typeof b.input === 'object' ? b.input : {};
    const run = await startRun(wf, input, { dry: !!b.dry, trigger: 'manual' });
    return json({ run });
  });
