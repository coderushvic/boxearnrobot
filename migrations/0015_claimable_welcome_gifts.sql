CREATE TABLE IF NOT EXISTS welcome_gift_claims (
  telegram_id TEXT PRIMARY KEY REFERENCES users(telegram_id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','claimed')),
  reward_bex INTEGER NOT NULL DEFAULT 55 CHECK (reward_bex = 55),
  reward_spins INTEGER NOT NULL DEFAULT 2 CHECK (reward_spins = 2),
  reward_boxes INTEGER NOT NULL DEFAULT 1 CHECK (reward_boxes = 1),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  claimed_at TEXT
);

-- Protect existing accounts from receiving the welcome gift a second time.
INSERT OR IGNORE INTO welcome_gift_claims (telegram_id,status,claimed_at)
SELECT telegram_id,'claimed',strftime('%Y-%m-%dT%H:%M:%fZ','now') FROM users;
