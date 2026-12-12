import { body, json, withUser } from '@/lib/api';
import { list } from '@/lib/db';
import { verifyChain } from '@/lib/audit';
import type { AuditEntry } from '@/lib/types';

const csvCell = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;

export const GET = (req: Request) =>
  withUser(async (u) => {
    const url = new URL(req.url);
    const entries = (await list<AuditEntry>('audit', u.id, 1000)).sort((a, b) => b.seq - a.seq);
    const format = url.searchParams.get('format');
    if (format === 'csv') {
      const rows = ['seq,time,action,entity,entityId,detail,prevHash,hash', ...entries.map((e) =>
        [e.seq, new Date(e.createdAt).toISOString(), e.action, e.entity, e.entityId, e.detail, e.prevHash, e.hash].map(csvCell).join(','))];
      return new Response(rows.join('\n'), { headers: { 'content-type': 'text/csv; charset=utf-8', 'content-disposition': 'attachment; filename="veyra-audit.csv"' } });
    }
    if (format === 'json') {
      const chain = await verifyChain(u.id);
      return new Response(JSON.stringify({ exportedAt: new Date().toISOString(), chain, entries }, null, 2), {
        headers: { 'content-type': 'application/json', 'content-disposition': 'attachment; filename="veyra-evidence-pack.json"' },
      });
    }
    return json({ entries: entries.slice(0, 200), chain: await verifyChain(u.id) });
  });
