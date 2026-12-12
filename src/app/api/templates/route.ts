import { json } from '@/lib/api';
import { TEMPLATES } from '@/lib/templates';
export async function GET() {
  return json({ templates: TEMPLATES });
}
