import { neon } from '@neondatabase/serverless';

let cachedSql = null;
let schemaReadyPromise = null;

export function getSql() {
  if (!cachedSql) {
    const connStr = process.env.DATABASE_URL || process.env.POSTGRES_URL;
    if (!connStr) {
      throw new Error('DATABASE_URL environment variable is not configured');
    }
    cachedSql = neon(connStr);
  }
  return cachedSql;
}

export async function ensureSchema() {
  const sql = getSql();
  if (!schemaReadyPromise) {
    schemaReadyPromise = (async () => {
      await sql`
        CREATE TABLE IF NOT EXISTS users (
          id TEXT PRIMARY KEY,
          email TEXT UNIQUE NOT NULL,
          name TEXT NOT NULL,
          password_hash TEXT NOT NULL,
          monthly_budget NUMERIC(12, 2) NOT NULL DEFAULT 40000,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
      `;
      await sql`
        CREATE TABLE IF NOT EXISTS transactions (
          id TEXT NOT NULL,
          user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          type TEXT NOT NULL CHECK (type IN ('income', 'expense')),
          title TEXT NOT NULL,
          amount NUMERIC(12, 2) NOT NULL,
          category TEXT NOT NULL,
          date TEXT NOT NULL,
          payment_method TEXT NOT NULL DEFAULT 'promptpay',
          note TEXT NOT NULL DEFAULT '',
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          PRIMARY KEY (user_id, id)
        )
      `;
      await sql`
        CREATE INDEX IF NOT EXISTS idx_transactions_user_date
        ON transactions (user_id, date DESC)
      `;
    })().catch((err) => {
      schemaReadyPromise = null;
      throw err;
    });
  }
  await schemaReadyPromise;
  return sql;
}
