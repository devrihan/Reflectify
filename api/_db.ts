import pg from 'pg';

export interface Database {
  query<T>(sql: string, params?: unknown[]): Promise<{ rows: T[] }>;
}

declare global {
  // Set by vite.config.ts and the tests to a small database on this computer.
  // eslint-disable-next-line no-var
  var localCommunityDb: Promise<Database> | undefined;
}

let pool: pg.Pool | undefined;

/** Returns null when no database has been set up. */
export async function database(): Promise<Database | null> {
  if (process.env.DATABASE_URL) {
    if (!pool) {
      const ca = process.env.DATABASE_CA;
      pool = new pg.Pool({
        connectionString: process.env.DATABASE_URL,
        max: 3,
        connectionTimeoutMillis: 10_000,
        ...(ca ? { ssl: { ca } } : {}),
      });
      pool.on('error', (error) => console.error('Database connection lost', error.message));
    }
    const current = pool;
    return { query: async <T>(sql: string, params?: unknown[]) => ({ rows: (await current.query(sql, params)).rows as T[] }) };
  }
  return globalThis.localCommunityDb ?? null;
}
