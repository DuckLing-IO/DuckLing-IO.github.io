CREATE TABLE IF NOT EXISTS page_totals (
  site TEXT NOT NULL,
  path TEXT NOT NULL,
  title TEXT NOT NULL DEFAULT '',
  views INTEGER NOT NULL DEFAULT 0 CHECK (views >= 0),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (site, path)
);

CREATE TABLE IF NOT EXISTS page_daily (
  site TEXT NOT NULL,
  path TEXT NOT NULL,
  day TEXT NOT NULL,
  views INTEGER NOT NULL DEFAULT 0 CHECK (views >= 0),
  PRIMARY KEY (site, path, day)
);

CREATE INDEX IF NOT EXISTS idx_page_totals_views
  ON page_totals (views DESC);

CREATE INDEX IF NOT EXISTS idx_page_daily_day_site
  ON page_daily (day DESC, site);

