import { redirect } from 'next/navigation';
import { currentUser, publicUser } from '@/lib/auth';
import { hasDb } from '@/lib/db';
import Shell from '@/components/Shell';

export const dynamic = 'force-dynamic';

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await currentUser();
  if (!user) redirect('/login');
  return <Shell user={publicUser(user) as any} persistent={hasDb}>{children}</Shell>;
}
