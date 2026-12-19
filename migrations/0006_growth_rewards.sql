-- GRAM growth programme, BEX-only tasks, mystery-box prizes and daily Prize Drop.
ALTER TABLE users ADD COLUMN referral_gram_started_at TEXT;
ALTER TABLE users ADD COLUMN balance_gram_micro INTEGER NOT NULL DEFAULT 0 CHECK (balance_gram_micro >= 0);
ALTER TABLE ledger ADD COLUMN amount_gram_micro INTEGER NOT NULL DEFAULT 0;
ALTER TABLE tasks ADD COLUMN reward_bex INTEGER NOT NULL DEFAULT 0 CHECK (reward_bex >= 0);
ALTER TABLE referrals ADD COLUMN gram_rewarded_at TEXT;
ALTER TABLE referrals ADD COLUMN gram_reward_micro INTEGER NOT NULL DEFAULT 0 CHECK (gram_reward_micro >= 0);
ALTER TABLE airdrop_participants ADD COLUMN rewarded_at TEXT;

CREATE TABLE IF NOT EXISTS gram_campaign_budget (
  campaign_key TEXT PRIMARY KEY,
  budget_micro INTEGER NOT NULL CHECK (budget_micro >= 0),
  spent_micro INTEGER NOT NULL DEFAULT 0 CHECK (spent_micro >= 0 AND spent_micro <= budget_micro),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
INSERT OR IGNORE INTO gram_campaign_budget (campaign_key, budget_micro, spent_micro)
VALUES ('referral_marketing', 18000000000, 0);

CREATE TABLE IF NOT EXISTS referral_milestone_rewards (
  inviter_id TEXT NOT NULL REFERENCES users(telegram_id),
  milestone INTEGER NOT NULL,
  reward_gram_micro INTEGER NOT NULL,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  PRIMARY KEY (inviter_id, milestone)
);

CREATE TABLE IF NOT EXISTS daily_spins (
  id TEXT PRIMARY KEY,
  telegram_id TEXT NOT NULL REFERENCES users(telegram_id),
  spin_date TEXT NOT NULL,
  reward_type TEXT NOT NULL CHECK (reward_type IN ('none','bex','gram','box')),
  reward_bex INTEGER NOT NULL DEFAULT 0 CHECK (reward_bex >= 0),
  reward_gram_micro INTEGER NOT NULL DEFAULT 0 CHECK (reward_gram_micro >= 0),
  boxes_delta INTEGER NOT NULL DEFAULT 0 CHECK (boxes_delta >= 0),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  UNIQUE (telegram_id, spin_date)
);
CREATE INDEX IF NOT EXISTS idx_daily_spins_date ON daily_spins(spin_date, created_at);

-- Social tasks stay visible as Coming Soon in the app, but cannot be submitted yet.
UPDATE tasks SET active = 0,
  reward_bex = CASE
    WHEN id = 'facebook-follow' THEN 30
    WHEN id = 'youtube-subscribe' THEN 37
    WHEN id = 'instagram-follow' THEN 25
    ELSE 0
  END
WHERE task_type IN ('facebook','telegram','youtube','instagram');
