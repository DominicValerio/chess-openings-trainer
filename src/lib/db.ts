// lib/db.ts
import { Pool, QueryResult } from 'pg';

const globalForDb = globalThis as unknown as {
  conn: Pool | undefined;
};

export const pool = globalForDb.conn ?? new Pool({
  connectionString: process.env.DATABASE_URL,
  max: 20,
  idleTimeoutMillis: 30000,
});

if (process.env.NODE_ENV !== 'production') globalForDb.conn = pool;

/**
 * Type-safe helper utility to recursively map snake_case keys to camelCase
 */
function camelCaseKeys(obj: unknown): unknown {
  if (Array.isArray(obj)) {
    return obj.map(v => camelCaseKeys(v));
  } else if (obj !== null && typeof obj === 'object' && obj.constructor === Object) {
    const rawObj = obj as Record<string, unknown>;
    return Object.keys(rawObj).reduce((result, key) => {
      const camelKey = key.replace(/_([a-z])/g, (_, g) => g.toUpperCase());
      result[camelKey] = camelCaseKeys(rawObj[key]);
      return result;
    }, {} as Record<string, unknown>);
  }
  return obj;
}

/**
 * Drop-in custom query wrapper that mimics your original camelCase transformer setup.
 * Explicitly typed using a generic structural constraint instead of 'any'.
 */
export async function sql<T = Record<string, unknown>>(
  queryText: string, 
  params: unknown[] = []
): Promise<T[]> {
  const res: QueryResult = await pool.query(queryText, params);
  return camelCaseKeys(res.rows) as T[];
}