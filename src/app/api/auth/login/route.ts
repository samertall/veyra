import { findByField } from '@/lib/db';
import { createSession, publicUser, verifyPassword } from '@/lib/auth';
import { audit } from '@/lib/audit';
import { body, err, json } from '@/lib/api';
import type { User } from '@/lib/types';

export async function POST(req: Request) {
  const b = await body(req);
  const email = String(b.email || '').trim().toLowerCase();
  const user = await findByField<User>('users', 'email', email);
  if (!user || !user.passwordHash || !(await verifyPassword(String(b.password || ''), user.passwordHash))) return err('bad_credentials', 401);
  await audit(user.id, 'user.login', 'user', user.id, email);
  await createSession(user);
  return json({ user: publicUser(user) });
}
