CREATE TABLE IF NOT EXISTS daily_spin_campaign (
  campaign_key TEXT PRIMARY KEY,
  budget_gram_micro INTEGER NOT NULL CHECK (budget_gram_micro >= 0),
  spent_gram_micro INTEGER NOT NULL DEFAULT 0 CHECK (spent_gram_micro >= 0),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

INSERT OR IGNORE INTO daily_spin_campaign (campaign_key, budget_gram_micro, spent_gram_micro)
VALUES ('daily_spin', 3500000000, 0);
