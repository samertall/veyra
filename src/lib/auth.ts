import { SignJWT, jwtVerify } from 'jose';
import bcrypt from 'bcryptjs';
import { cookies } from 'next/headers';
import { get, put, uid, hasDb } from './db';
import type { User } from './types';

const secret = () =>
  new TextEncoder().encode(process.env.AUTH_SECRET || 'dev-only-insecure-secret-change-me-please-0123456789');

export const COOKIE = 'veyra_session';

export async function hashPassword(p: string) {
  return bcrypt.hash(p, 10);
}
export async function verifyPassword(p: string, h: string) {
  return bcrypt.compare(p, h);
}

export async function createSession(user: Pick<User, 'id' | 'email' | 'name'>) {
  const token = await new SignJWT({ email: user.email, name: user.name })
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(user.id)
    .setIssuedAt()
    .setExpirationTime('14d')
    .sign(secret());
  const jar = await cookies();
  jar.set(COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 60 * 60 * 24 * 14,
  });
}

export async function destroySession() {
  const jar = await cookies();
  jar.delete(COOKIE);
}

/** Returns the signed-in user, or null. */
export async function currentUser(): Promise<User | null> {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret());
    const id = String(payload.sub);
    let user = await get<User>('users', id);
    if (!user && !hasDb) {
      // Non-persistent demo store lost its memory (serverless cold start): restore the account shell.
      user = await put<User>('users', {
        id,
        ownerId: id,
        createdAt: Date.now(),
        email: String(payload.email),
        name: String(payload.name || ''),
        passwordHash: '',
        hourlyRate: 40,
        currency: 'USD',
      });
    }
    return user;
  } catch {
    return null;
  }
}

export function newUserId() {
  return uid('u_');
}

export function publicUser(u: User) {
  const { passwordHash, ...rest } = u;
  return rest;
}
