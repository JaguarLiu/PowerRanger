CREATE TABLE IF NOT EXISTS movers (
  symbol     TEXT PRIMARY KEY,
  name       TEXT,
  last_close REAL,
  volume     INTEGER,
  chg_1d     REAL,
  chg_5d     REAL,
  chg_10d    REAL,
  chg_20d    REAL,
  as_of      TEXT,
  updated_at TEXT
);

CREATE TABLE IF NOT EXISTS candles (
  symbol TEXT NOT NULL,
  date   TEXT NOT NULL,
  o REAL, h REAL, l REAL, c REAL, v INTEGER,
  PRIMARY KEY (symbol, date)
);
CREATE INDEX IF NOT EXISTS idx_candles_symbol ON candles(symbol);
