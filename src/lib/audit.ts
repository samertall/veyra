import { createHash } from 'node:crypto';
import { list, put, uid } from './db';
import type { AuditEntry } from './types';

const sha = (s: string) => createHash('sha256').update(s).digest('hex');

function digest(e: Pick<AuditEntry, 'seq' | 'action' | 'entity' | 'entityId' | 'detail' | 'createdAt' | 'prevHash'>) {
  return sha([e.prevHash, e.seq, e.createdAt, e.action, e.entity, e.entityId, e.detail].join('|'));
}

const locks: Map<string, Promise<unknown>> = ((globalThis as any).__veyra_audit_locks ||= new Map());

/** Append a tamper-evident entry: every record hashes the previous one. Appends are serialised per workspace. */
export function audit(ownerId: string, action: string, entity: string, entityId: string, detail = ''): Promise<AuditEntry> {
  const prev = locks.get(ownerId) || Promise.resolve();
  const next = prev.catch(() => {}).then(() => append(ownerId, action, entity, entityId, detail));
  locks.set(ownerId, next);
  next.finally(() => { if (locks.get(ownerId) === next) locks.delete(ownerId); }).catch(() => {});
  return next;
}

async function append(ownerId: string, action: string, entity: string, entityId: string, detail: string) {
  const recent = await list<AuditEntry>('audit', ownerId, 25);
  const last = recent.reduce<AuditEntry | undefined>((m, e) => (!m || e.seq > m.seq ? e : m), undefined);
  const seq = (last?.seq ?? 0) + 1;
  const prevHash = last?.hash ?? 'GENESIS';
  const createdAt = Date.now();
  const base = { seq, action, entity, entityId, detail: detail.slice(0, 500), createdAt, prevHash };
  const entry: AuditEntry = { id: uid('a_'), ownerId, ...base, hash: digest(base) };
  await put('audit', entry);
  return entry;
}

export async function verifyChain(ownerId: string) {
  const all = (await list<AuditEntry>('audit', ownerId, 5000)).sort((a, b) => a.seq - b.seq);
  let prev = 'GENESIS';
  for (const e of all) {
    if (e.prevHash !== prev || digest(e) !== e.hash) return { ok: false, count: all.length, brokenAt: e.seq };
    prev = e.hash;
  }
  return { ok: true, count: all.length, brokenAt: null as number | null };
}
