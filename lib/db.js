import { Pool } from 'pg';

// Um único pool reaproveitado entre chamadas (importante na Vercel).
let pool;
let schemaReady;

export function getPool() {
  if (!process.env.DATABASE_URL) {
    throw new Error('DATABASE_URL não configurada. Veja o README.md.');
  }
  if (!pool) {
    pool = new Pool({
      connectionString: process.env.DATABASE_URL,
      ssl: /localhost|127\.0\.0\.1/.test(process.env.DATABASE_URL)
        ? false
        : { rejectUnauthorized: false },
      max: 3,
    });
  }
  return pool;
}

// Cria as tabelas sozinho na primeira visita — o Marcelo não precisa
// rodar nenhum comando SQL.
export async function ensureSchema() {
  if (!schemaReady) {
    schemaReady = (async () => {
      const db = getPool();
      await db.query(`
        CREATE TABLE IF NOT EXISTS users (
          id SERIAL PRIMARY KEY,
          nickname TEXT NOT NULL UNIQUE,
          display_name TEXT NOT NULL,
          password_hash TEXT NOT NULL,
          bio TEXT NOT NULL DEFAULT '',
          is_admin BOOLEAN NOT NULL DEFAULT FALSE,
          created_at TIMESTAMPTZ NOT NULL DEFAULT now()
        );
        CREATE TABLE IF NOT EXISTS topics (
          id SERIAL PRIMARY KEY,
          category TEXT NOT NULL,
          title TEXT NOT NULL,
          body TEXT NOT NULL DEFAULT '',
          author_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          pinned BOOLEAN NOT NULL DEFAULT FALSE,
          views INTEGER NOT NULL DEFAULT 0,
          zip_name TEXT,
          zip_size INTEGER,
          zip_data BYTEA,
          zip_url TEXT,
          created_at TIMESTAMPTZ NOT NULL DEFAULT now()
        );
        CREATE TABLE IF NOT EXISTS replies (
          id SERIAL PRIMARY KEY,
          topic_id INTEGER NOT NULL REFERENCES topics(id) ON DELETE CASCADE,
          author_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          body TEXT NOT NULL,
          created_at TIMESTAMPTZ NOT NULL DEFAULT now()
        );
        CREATE TABLE IF NOT EXISTS likes (
          topic_id INTEGER NOT NULL REFERENCES topics(id) ON DELETE CASCADE,
          user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          PRIMARY KEY (topic_id, user_id)
        );
        ALTER TABLE topics ADD COLUMN IF NOT EXISTS zip_url TEXT;
        CREATE INDEX IF NOT EXISTS idx_topics_category ON topics(category);
        CREATE INDEX IF NOT EXISTS idx_replies_topic ON replies(topic_id);
      `);
    })();
  }
  return schemaReady;
}

export async function query(text, params) {
  await ensureSchema();
  return getPool().query(text, params);
}
