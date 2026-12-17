CREATE TABLE IF NOT EXISTS riwayat (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  alat        TEXT NOT NULL,
  detail      TEXT NOT NULL,          -- JSON: nama metrik -> nilai
  kesimpulan  TEXT NOT NULL DEFAULT '',
  dibuat_pada TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
