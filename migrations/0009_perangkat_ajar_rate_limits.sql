-- Batas percobaan form akses perangkat ajar per IP per hari.
CREATE TABLE IF NOT EXISTS perangkat_ajar_rate_limits (
  ip_hash TEXT NOT NULL,
  window_start INTEGER NOT NULL,
  jumlah INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (ip_hash, window_start)
);
