-- Correct the welcome gift defaults while preserving historical claimed allocations.
ALTER TABLE ledger ADD COLUMN spins_delta INTEGER NOT NULL DEFAULT 0;

ALTER TABLE welcome_gift_claims RENAME TO welcome_gift_claims_v15;
CREATE TABLE welcome_gift_claims (
  telegram_id TEXT PRIMARY KEY REFERENCES users(telegram_id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','claimed')),
  reward_bex INTEGER NOT NULL DEFAULT 55 CHECK (reward_bex = 55),
  reward_spins INTEGER NOT NULL DEFAULT 1 CHECK (reward_spins BETWEEN 0 AND 10),
  reward_boxes INTEGER NOT NULL DEFAULT 2 CHECK (reward_boxes BETWEEN 0 AND 20),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  claimed_at TEXT
);
INSERT INTO welcome_gift_claims (telegram_id,status,reward_bex,reward_spins,reward_boxes,created_at,claimed_at)
SELECT telegram_id,status,reward_bex,
       CASE WHEN status='pending' THEN 1 ELSE reward_spins END,
       CASE WHEN status='pending' THEN 2 ELSE reward_boxes END,
       created_at,claimed_at
FROM welcome_gift_claims_v15;
DROP TABLE welcome_gift_claims_v15;

-- Add a dedicated welcome_gift notification type without changing existing notifications.
ALTER TABLE notifications RENAME TO notifications_v15;
CREATE TABLE notifications (
  id TEXT PRIMARY KEY,
  telegram_id TEXT NOT NULL REFERENCES users(telegram_id) ON DELETE CASCADE,
  type TEXT NOT NULL DEFAULT 'announcement' CHECK (type IN ('announcement','boxes','welcome_gift')),
  title TEXT NOT NULL CHECK (length(title) BETWEEN 1 AND 120),
  body TEXT NOT NULL CHECK (length(body) BETWEEN 1 AND 1000),
  dedupe_key TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  read_at TEXT
);
INSERT INTO notifications (id,telegram_id,type,title,body,dedupe_key,created_at,read_at)
SELECT id,telegram_id,type,title,body,dedupe_key,created_at,read_at FROM notifications_v15;
DROP TABLE notifications_v15;
CREATE UNIQUE INDEX IF NOT EXISTS idx_notifications_dedupe
  ON notifications(telegram_id, dedupe_key)
  WHERE dedupe_key IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_notifications_user_created
  ON notifications(telegram_id, created_at DESC);
