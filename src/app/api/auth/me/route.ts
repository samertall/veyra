import { currentUser, publicUser } from '@/lib/auth';
import { json } from '@/lib/api';
import { hasDb } from '@/lib/db';
import { aiEnabled } from '@/lib/ai';

export async function GET() {
  const u = await currentUser();
  return json({ user: u ? publicUser(u) : null, storage: hasDb ? 'postgres' : 'memory', ai: aiEnabled() });
}
