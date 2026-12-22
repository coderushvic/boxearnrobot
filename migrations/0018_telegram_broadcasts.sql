CREATE TABLE IF NOT EXISTS telegram_broadcasts (
  id TEXT PRIMARY KEY,
  target TEXT NOT NULL CHECK (target IN ('bot','channel')),
  message TEXT NOT NULL CHECK (length(message) BETWEEN 1 AND 4096),
  status TEXT NOT NULL DEFAULT 'queued' CHECK (status IN ('queued','sending','completed','failed')),
  cursor_telegram_id TEXT NOT NULL DEFAULT '0',
  recipient_total INTEGER NOT NULL DEFAULT 0,
  sent_count INTEGER NOT NULL DEFAULT 0,
  failed_count INTEGER NOT NULL DEFAULT 0,
  last_error TEXT,
  created_by TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  completed_at TEXT
);

CREATE INDEX IF NOT EXISTS idx_telegram_broadcasts_status_created
  ON telegram_broadcasts(status, created_at);
