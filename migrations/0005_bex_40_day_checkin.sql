ALTER TABLE users ADD COLUMN balance_bex INTEGER NOT NULL DEFAULT 0 CHECK (balance_bex >= 0);
ALTER TABLE users ADD COLUMN checkin_progress_day INTEGER NOT NULL DEFAULT 0 CHECK (checkin_progress_day BETWEEN 0 AND 40);
ALTER TABLE ledger ADD COLUMN amount_bex INTEGER NOT NULL DEFAULT 0;
UPDATE users SET checkin_progress_day = checkin_day WHERE checkin_day BETWEEN 1 AND 7;
