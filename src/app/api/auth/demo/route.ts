import { put } from '@/lib/db';
import { createSession, hashPassword, newUserId } from '@/lib/auth';
import { json } from '@/lib/api';
import { seedWorkspace } from '@/lib/workflows';
import { audit } from '@/lib/audit';
import type { User } from '@/lib/types';

export const maxDuration = 60;

export async function POST() {
  const id = newUserId();
  const user: User = {
    id, ownerId: id, createdAt: Date.now(), email: `guest-${id.slice(2, 10)}@demo.veyra`, name: 'Guest',
    passwordHash: await hashPassword(crypto.randomUUID()), hourlyRate: 40, currency: 'USD', guest: true,
  };
  await put('users', user);
  await audit(id, 'user.guest', 'user', id, 'demo workspace');
  await seedWorkspace(user);
  await createSession(user);
  return json({ ok: true });
}
