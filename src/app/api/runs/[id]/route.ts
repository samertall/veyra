import { err, json, withUser } from '@/lib/api';
import { get } from '@/lib/db';
import type { Run } from '@/lib/types';

export const GET = (_: Request, { params }: { params: Promise<{ id: string }> }) =>
  withUser(async (u) => {
    const run = await get<Run>('runs', (await params).id);
    if (!run || run.ownerId !== u.id) return err('not_found', 404);
    return json({ run });
  });
