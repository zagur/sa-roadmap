CREATE TABLE IF NOT EXISTS progress_events (
  seq INTEGER PRIMARY KEY AUTOINCREMENT,
  owner TEXT NOT NULL,
  op_id TEXT NOT NULL UNIQUE,
  field TEXT NOT NULL,
  item_id TEXT NOT NULL,
  value TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS progress_events_latest
  ON progress_events(owner, field, item_id, seq DESC);
