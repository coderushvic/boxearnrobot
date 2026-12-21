CREATE TABLE IF NOT EXISTS telegram_referral_starts (
  invitee_id TEXT PRIMARY KEY,
  inviter_id TEXT NOT NULL REFERENCES users(telegram_id),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  CHECK (invitee_id <> inviter_id)
);

CREATE INDEX IF NOT EXISTS idx_telegram_referral_starts_inviter
  ON telegram_referral_starts(inviter_id);
