CREATE TABLE IF NOT EXISTS onboarding_state (
  telegram_id TEXT PRIMARY KEY REFERENCES users(telegram_id),
  current_step INTEGER NOT NULL DEFAULT 0 CHECK (current_step BETWEEN 0 AND 4),
  completed_at TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
-- Existing members have already passed onboarding; only accounts created after this
-- migration should be routed through the new first-run experience.
INSERT OR IGNORE INTO onboarding_state (telegram_id,current_step,completed_at)
SELECT telegram_id,4,strftime('%Y-%m-%dT%H:%M:%fZ','now') FROM users;

CREATE TABLE IF NOT EXISTS daily_spin_test_credits (
  telegram_id TEXT PRIMARY KEY REFERENCES users(telegram_id),
  spins_remaining INTEGER NOT NULL DEFAULT 0 CHECK (spins_remaining >= 0),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

CREATE TABLE IF NOT EXISTS referral_welcome_gifts (
  invitee_id TEXT PRIMARY KEY REFERENCES users(telegram_id),
  inviter_id TEXT NOT NULL REFERENCES users(telegram_id),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  CHECK (invitee_id <> inviter_id)
);

CREATE TABLE IF NOT EXISTS referral_snapshot_rewards (
  invitee_id TEXT PRIMARY KEY REFERENCES users(telegram_id),
  inviter_id TEXT NOT NULL REFERENCES users(telegram_id),
  reward_bex INTEGER NOT NULL DEFAULT 25 CHECK (reward_bex = 25),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  CHECK (invitee_id <> inviter_id)
);
CREATE INDEX IF NOT EXISTS idx_referral_snapshot_rewards_inviter ON referral_snapshot_rewards(inviter_id);
