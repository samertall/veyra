import { body, err, json } from '@/lib/api';
import { listAll } from '@/lib/db';
import { startRun } from '@/lib/engine';
import type { Workflow } from '@/lib/types';

export const maxDuration = 60;

/** Public trigger: POST JSON to /api/hooks/<token> to run a workflow from any system. */
export async function POST(req: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const wf = (await listAll<Workflow>('workflows')).find((w) => w.trigger?.token === token);
  if (!wf) return err('unknown_token', 404);
  const input = await body(req);
  const run = await startRun(wf, input && typeof input === 'object' ? input : {}, { trigger: 'webhook' });
  return json({ runId: run.id, status: run.status });
}
