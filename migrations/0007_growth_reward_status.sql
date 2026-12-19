-- Add fields omitted from the first applied growth migration.
ALTER TABLE users ADD COLUMN referral_gram_started_at TEXT;
ALTER TABLE airdrop_participants ADD COLUMN rewarded_at TEXT;
