-- ===========================================================================
-- Notifications — one row per recipient. "Latest updates" bell.
-- ===========================================================================
CREATE TABLE IF NOT EXISTS notifications (
  id          TEXT PRIMARY KEY,
  account_id  TEXT NOT NULL,                 -- who sees it
  type        TEXT,                           -- account | submission | review | system
  title       TEXT NOT NULL,
  body        TEXT,
  link        TEXT,                           -- where clicking it goes
  read        INTEGER NOT NULL DEFAULT 0,     -- 0 = unread, 1 = read
  created_at  INTEGER NOT NULL,
  FOREIGN KEY (account_id) REFERENCES accounts(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_notif_account ON notifications(account_id, read, created_at);
