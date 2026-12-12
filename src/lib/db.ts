import postgres from 'postgres';

export interface Doc {
  id: string;
  ownerId: string;
  createdAt: number;
  [k: string]: any;
}

const g = globalThis as any;
const mem: Map<string, Map<string, Doc>> = (g.__veyra_mem ||= new Map());

export const hasDb = !!process.env.DATABASE_URL;

let sql: ReturnType<typeof postgres> | null = null;
function client() {
  if (!sql) sql = postgres(process.env.DATABASE_URL!, { ssl: 'require', max: 3, idle_timeout: 20, connect_timeout: 15 });
  return sql;
}

let ready: Promise<unknown> | null = null;
async function init() {
  if (!hasDb) return;
  ready ||= (async () => {
    const s = client();
    await s`create table if not exists docs (
      col text not null, id text not null, owner text not null, created bigint not null, data jsonb not null,
      primary key (col, id))`;
    await s`create index if not exists docs_owner_idx on docs (col, owner, created desc)`;
    await s`create index if not exists docs_email_idx on docs ((data->>'email')) where col = 'users'`;
  })().catch((e) => {
    ready = null;
    throw e;
  });
  await ready;
}

function table(col: string) {
  let t = mem.get(col);
  if (!t) mem.set(col, (t = new Map()));
  return t;
}

export function uid(prefix = '') {
  const b = crypto.getRandomValues(new Uint8Array(9));
  return prefix + Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('');
}

export async function put<T extends Doc>(col: string, doc: T): Promise<T> {
  if (!hasDb) {
    table(col).set(doc.id, doc);
    return doc;
  }
  await init();
  const s = client();
  await s`insert into docs (col, id, owner, created, data) values (${col}, ${doc.id}, ${doc.ownerId}, ${doc.createdAt}, ${s.json(doc as any)})
    on conflict (col, id) do update set data = excluded.data`;
  return doc;
}

export async function get<T extends Doc>(col: string, id: string): Promise<T | null> {
  if (!hasDb) return (table(col).get(id) as T) || null;
  await init();
  const r = await client()`select data from docs where col = ${col} and id = ${id}`;
  return (r[0]?.data as T) || null;
}

export async function list<T extends Doc>(col: string, ownerId: string, limit = 500): Promise<T[]> {
  if (!hasDb) {
    return [...table(col).values()]
      .filter((d) => d.ownerId === ownerId)
      .sort((a, b) => b.createdAt - a.createdAt)
      .slice(0, limit) as T[];
  }
  await init();
  const r = await client()`select data from docs where col = ${col} and owner = ${ownerId} order by created desc limit ${limit}`;
  return r.map((x) => x.data as T);
}

export async function listAll<T extends Doc>(col: string, limit = 1000): Promise<T[]> {
  if (!hasDb) return [...table(col).values()].slice(0, limit) as T[];
  await init();
  const r = await client()`select data from docs where col = ${col} order by created desc limit ${limit}`;
  return r.map((x) => x.data as T);
}

export async function remove(col: string, id: string) {
  if (!hasDb) {
    table(col).delete(id);
    return;
  }
  await init();
  await client()`delete from docs where col = ${col} and id = ${id}`;
}

export async function findByField<T extends Doc>(col: string, field: string, value: string): Promise<T | null> {
  if (!hasDb) {
    for (const d of table(col).values()) if (d[field] === value) return d as T;
    return null;
  }
  await init();
  const r = await client()`select data from docs where col = ${col} and data->>${field} = ${value} limit 1`;
  return (r[0]?.data as T) || null;
}
