import { json, withUser } from '@/lib/api';
import { list } from '@/lib/db';
import type { Approval } from '@/lib/types';

export const GET = () => withUser(async (u) => json({ approvals: await list<Approval>('approvals', u.id, 200) }));
