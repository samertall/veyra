import { findByField, put } from '@/lib/db';
import { createSession, hashPassword, newUserId, publicUser } from '@/lib/auth';
import { audit } from '@/lib/audit';
import { body, err, json } from '@/lib/api';
import type { User } from '@/lib/types';

export async function POST(req: Request) {
  const b = await body(req);
  const email = String(b.email || '').trim().toLowerCase();
  const password = String(b.password || '');
  const name = String(b.name || '').trim().slice(0, 80) || email.split('@')[0];
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return err('invalid_email');
  if (password.length < 8) return err('weak_password');
  if (await findByField('users', 'email', email)) return err('email_taken', 409);
  const id = newUserId();
  const user: User = { id, ownerId: id, createdAt: Date.now(), email, name, passwordHash: await hashPassword(password), hourlyRate: 40, currency: 'USD' };
  await put('users', user);
  await audit(id, 'user.registered', 'user', id, email);
  await createSession(user);
  return json({ user: publicUser(user) });
}
