import { NextResponse } from 'next/server';
import { currentUser } from './auth';
import type { User } from './types';

export const json = (data: unknown, status = 200) => NextResponse.json(data, { status });
export const err = (message: string, status = 400) => NextResponse.json({ error: message }, { status });

export async function withUser(fn: (u: User) => Promise<Response>): Promise<Response> {
  const u = await currentUser();
  if (!u) return err('unauthorized', 401);
  try {
    return await fn(u);
  } catch (e: any) {
    console.error(e);
    return err(e?.message || 'server error', 500);
  }
}

export async function body<T = any>(req: Request): Promise<T> {
  try {
    return (await req.json()) as T;
  } catch {
    return {} as T;
  }
}
