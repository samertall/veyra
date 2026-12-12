import { json, withUser } from '@/lib/api';
import { list } from '@/lib/db';
import type { Run } from '@/lib/types';

export const GET = () =>
  withUser(async (u) => {
    const runs = await list<Run>('runs', u.id, 200);
    return json({ runs: runs.map(({ logs, vars, stepOut, input, ...r }) => ({ ...r, steps: logs.length })) });
  });
