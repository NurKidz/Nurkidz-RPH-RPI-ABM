-- ===========================================================================
-- Portal Nur Kidz — initial database schema (D1 / SQLite)
-- Stage 2 uses: accounts, sessions, students, audit_log.
-- The record tables (rpi, rph, bbm, remarks, versions) are created now so the
-- foundation is complete; later stages fill in their screens.
-- ===========================================================================

-- ---- Accounts (staff logins + roles) -------------------------------------
-- role is one of: admin, pengetua, penolong, pendidik
CREATE TABLE IF NOT EXISTS accounts (
  id             TEXT PRIMARY KEY,           -- uuid
  user_id        TEXT NOT NULL UNIQUE,       -- login id, e.g. KP01
  name           TEXT NOT NULL,
  role           TEXT NOT NULL DEFAULT 'pendidik',
  branch         TEXT,                        -- kota-puteri | adda-heights | (null = all)
  password_hash  TEXT NOT NULL,
  password_salt  TEXT NOT NULL,
  active         INTEGER NOT NULL DEFAULT 1,  -- 1 = active, 0 = disabled
  created_at     INTEGER NOT NULL,
  updated_at     INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_accounts_role ON accounts(role);

-- ---- Sessions (login cookies) --------------------------------------------
CREATE TABLE IF NOT EXISTS sessions (
  token       TEXT PRIMARY KEY,              -- random 256-bit hex
  account_id  TEXT NOT NULL,
  created_at  INTEGER NOT NULL,
  expires_at  INTEGER NOT NULL,
  FOREIGN KEY (account_id) REFERENCES accounts(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_sessions_account ON sessions(account_id);

-- ---- Students -------------------------------------------------------------
CREATE TABLE IF NOT EXISTS students (
  id          TEXT PRIMARY KEY,              -- keep original UUIDs on import
  name        TEXT NOT NULL,
  branch      TEXT,
  year        INTEGER,
  semester    TEXT,
  profile     TEXT,                           -- JSON: dob, diagnosis, ref no, etc.
  created_at  INTEGER NOT NULL,
  updated_at  INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_students_branch ON students(branch);

-- ---- RPI (one shared record per student + period) ------------------------
CREATE TABLE IF NOT EXISTS rpi (
  id          TEXT PRIMARY KEY,
  student_id  TEXT NOT NULL,
  year        INTEGER,
  semester    TEXT,
  status      TEXT NOT NULL DEFAULT 'draf',   -- draf|hantar|semak|betul
  data        TEXT,                            -- JSON: all 18 pages
  revision    INTEGER NOT NULL DEFAULT 0,      -- bumped on each save (overwrite guard)
  updated_by  TEXT,
  updated_at  INTEGER NOT NULL,
  FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_rpi_student ON rpi(student_id);

-- ---- RPH (EDU and OT) -----------------------------------------------------
CREATE TABLE IF NOT EXISTS rph (
  id           TEXT PRIMARY KEY,
  kind         TEXT NOT NULL,                 -- 'edu' | 'ot'
  student_id   TEXT NOT NULL,
  educator_id  TEXT,                          -- owner account
  title        TEXT,
  year         INTEGER,
  semester     TEXT,
  status       TEXT NOT NULL DEFAULT 'draf',
  data         TEXT,                           -- JSON: all pages + jadual
  revision     INTEGER NOT NULL DEFAULT 0,
  updated_at   INTEGER NOT NULL,
  deleted_at   INTEGER,                        -- soft delete (trash)
  FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_rph_student ON rph(student_id);
CREATE INDEX IF NOT EXISTS idx_rph_kind ON rph(kind);

-- ---- BBM (teaching aids: metadata + one file in R2) ----------------------
CREATE TABLE IF NOT EXISTS bbm (
  id            TEXT PRIMARY KEY,
  student_id    TEXT NOT NULL,
  educator_id   TEXT,
  title         TEXT,
  file_key      TEXT,                          -- R2 object key
  file_name     TEXT,
  file_type     TEXT,
  file_size     INTEGER,
  due_date      TEXT,
  note          TEXT,
  status        TEXT NOT NULL DEFAULT 'draf',
  updated_at    INTEGER NOT NULL,
  deleted_at    INTEGER,
  FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_bbm_student ON bbm(student_id);

-- ---- Remarks (Catatan) — visible to educator + supervisor ----------------
CREATE TABLE IF NOT EXISTS remarks (
  id           TEXT PRIMARY KEY,
  record_type  TEXT NOT NULL,                 -- rpi|rph|bbm
  record_id    TEXT NOT NULL,
  page_no      INTEGER,                        -- null = whole-record remark
  author_id    TEXT,
  author_name  TEXT,
  body         TEXT,
  created_at   INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_remarks_record ON remarks(record_type, record_id);

-- ---- Version history ------------------------------------------------------
CREATE TABLE IF NOT EXISTS versions (
  id           TEXT PRIMARY KEY,
  record_type  TEXT NOT NULL,
  record_id    TEXT NOT NULL,
  snapshot     TEXT,                           -- JSON copy of data at save time
  author_id    TEXT,
  author_name  TEXT,
  created_at   INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_versions_record ON versions(record_type, record_id);

-- ---- Audit log (who did what; helps with the children-data safety rule) --
CREATE TABLE IF NOT EXISTS audit_log (
  id          TEXT PRIMARY KEY,
  account_id  TEXT,
  action      TEXT NOT NULL,
  detail      TEXT,
  created_at  INTEGER NOT NULL
);
