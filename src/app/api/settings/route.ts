import { body, json, withUser } from '@/lib/api';
import { put } from '@/lib/db';
import { audit } from '@/lib/audit';
import { publicUser } from '@/lib/auth';

export const PUT = (req: Request) =>
  withUser(async (u) => {
    const b = await body(req);
    if (b.name !== undefined) u.name = String(b.name).slice(0, 80) || u.name;
    if (b.hourlyRate !== undefined) u.hourlyRate = Math.min(Math.max(Number(b.hourlyRate) || 0, 0), 10000);
    if (b.currency !== undefined) u.currency = String(b.currency).slice(0, 4).toUpperCase() || 'USD';
    await put('users', u);
    await audit(u.id, 'settings.updated', 'user', u.id, '');
    return json({ user: publicUser(u) });
  });
