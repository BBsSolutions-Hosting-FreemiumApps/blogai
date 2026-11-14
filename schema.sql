-- D1-schema voor auto-nieuws (al toegepast op database auto-nieuws,
-- id cd4efe39-dfd0-4dbf-b777-9041d65c17c9, regio WEUR).
-- Wordt niet door de Worker uitgevoerd; bewaard ter referentie.

CREATE TABLE IF NOT EXISTS posts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  link TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  summary TEXT,
  source TEXT NOT NULL,
  published_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  state TEXT NOT NULL DEFAULT 'pending',
  attempts INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS idx_posts_created ON posts(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_posts_state ON posts(state);
