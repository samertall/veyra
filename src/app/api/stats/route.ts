import { json, withUser } from '@/lib/api';
import { list } from '@/lib/db';
import { allWorkflows } from '@/lib/workflows';
import { detectDrift, riskScore } from '@/lib/insights';
import { verifyChain } from '@/lib/audit';
import type { Approval, Run } from '@/lib/types';

export const GET = () =>
  withUser(async (u) => {
    const [runs, wfs, approvals, chain] = await Promise.all([
      list<Run>('runs', u.id, 1000), allWorkflows(u.id), list<Approval>('approvals', u.id, 200), verifyChain(u.id),
    ]);
    const real = runs.filter((r) => !r.dry);
    const done = real.filter((r) => r.status === 'completed');
    const finished = real.filter((r) => r.status === 'completed' || r.status === 'failed');
    const minutes = done.reduce((a, r) => a + (r.minutesSaved || 0), 0);
    const days: { day: string; completed: number; failed: number }[] = [];
    for (let i = 13; i >= 0; i--) {
      const d = new Date(Date.now() - i * 86400000);
      const key = d.toISOString().slice(0, 10);
      const rs = real.filter((r) => new Date(r.createdAt).toISOString().slice(0, 10) === key);
      days.push({ day: key.slice(5), completed: rs.filter((r) => r.status === 'completed').length, failed: rs.filter((r) => r.status === 'failed').length });
    }
    return json({
      workflows: wfs.length,
      runs: real.length,
      successRate: finished.length ? Math.round((done.length / finished.length) * 100) : null,
      hoursSaved: Math.round((minutes / 60) * 10) / 10,
      moneySaved: Math.round((minutes / 60) * u.hourlyRate),
      currency: u.currency,
      pendingApprovals: approvals.filter((a) => a.status === 'pending').length,
      days,
      drift: detectDrift(wfs, runs),
      highRisk: wfs.map((w) => ({ id: w.id, name: w.name, ...riskScore(w) })).filter((r) => r.level === 'high'),
      recent: runs.slice(0, 6).map(({ logs, vars, stepOut, input, ...r }) => r),
      chain,
    });
  });
