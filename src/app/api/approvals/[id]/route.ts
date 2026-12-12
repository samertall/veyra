import { body, err, json, withUser } from '@/lib/api';
import { get } from '@/lib/db';
import { decideApproval } from '@/lib/engine';
import type { Approval } from '@/lib/types';

export const maxDuration = 60;

export const POST = (req: Request, { params }: { params: Promise<{ id: string }> }) =>
  withUser(async (u) => {
    const ap = await get<Approval>('approvals', (await params).id);
    if (!ap || ap.ownerId !== u.id) return err('not_found', 404);
    if (ap.status !== 'pending') return err('already_decided', 409);
    const b = await body(req);
    const run = await decideApproval(ap, !!b.approve, String(b.comment || ''), u.name || u.email);
    return json({ approval: ap, run });
  });
