CREATE TABLE IF NOT EXISTS daily_spin_campaign_window (
  campaign_key TEXT PRIMARY KEY,
  starts_at TEXT NOT NULL,
  ends_at TEXT NOT NULL
);
INSERT OR IGNORE INTO daily_spin_campaign_window (campaign_key, starts_at, ends_at)
VALUES ('daily_spin', '2026-12-20T16:42:46.200Z', '2027-01-01T16:42:46.200Z');
