import { attachDatabasePool } from '@vercel/functions';
import { drizzle, type NodePgDatabase } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import * as schema from './schema';

export type CartGeistDatabase = NodePgDatabase<typeof schema>;

interface GlobalDbCache {
  __cgPool?: Pool;
  __cgDb?: CartGeistDatabase;
}

const g = globalThis as unknown as GlobalDbCache;

export function hasDatabaseUrl(): boolean {
  return Boolean(process.env.DATABASE_URL && process.env.DATABASE_URL.trim().length > 0);
}

export function getPool(): Pool {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error('DATABASE_URL is not configured for CartGeist OS Neon Postgres.');
  }
  if (!g.__cgPool) {
    g.__cgPool = new Pool({
      connectionString,
      max: 5,
      idleTimeoutMillis: 15000,
    });
    attachDatabasePool(g.__cgPool);
  }
  return g.__cgPool;
}

export function getDb(): CartGeistDatabase {
  if (!g.__cgDb) {
    g.__cgDb = drizzle(getPool(), { schema });
  }
  return g.__cgDb;
}

export { schema };
