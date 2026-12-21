CREATE TABLE IF NOT EXISTS airdrop_share_confirmations (
  telegram_id TEXT PRIMARY KEY REFERENCES users(telegram_id),
  telegram_shared_at TEXT,
  social_shared_at TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
