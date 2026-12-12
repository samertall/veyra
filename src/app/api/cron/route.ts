import { err, json } from '@/lib/api';
import { listAll, put } from '@/lib/db';
import { startRun } from '@/lib/engine';
import type { Workflow } from '@/lib/types';

export const maxDuration = 60;

/** Runs scheduled workflows. Vercel Cron calls this daily; call hourly from any external scheduler for "hourly" workflows. */
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (secret && req.headers.get('authorization') !== `Bearer ${secret}`) return err('forbidden', 403);
  const now = Date.now();
  const due = (await listAll<Workflow>('workflows')).filter((w) => {
    if (w.trigger?.schedule === 'off' || !w.trigger?.schedule) return false;
    const every = w.trigger.schedule === 'hourly' ? 3600_000 : 86_400_000;
    return now - (w.lastScheduledAt || 0) >= every - 60_000;
  });
  const results = [];
  for (const wf of due.slice(0, 10)) {
    wf.lastScheduledAt = now;
    await put('workflows', wf);
    const run = await startRun(wf, wf.trigger.sampleInput || {}, { trigger: 'schedule' });
    results.push({ workflow: wf.id, run: run.id, status: run.status });
  }
  return json({ ran: results.length, results });
}
