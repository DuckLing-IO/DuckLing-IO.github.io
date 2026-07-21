CREATE TABLE IF NOT EXISTS audience_visitors (
  site TEXT NOT NULL,
  path TEXT NOT NULL,
  day TEXT NOT NULL,
  visitor_hash TEXT NOT NULL,
  country TEXT NOT NULL DEFAULT 'XX',
  device TEXT NOT NULL DEFAULT 'unknown',
  browser TEXT NOT NULL DEFAULT 'unknown',
  os TEXT NOT NULL DEFAULT 'unknown',
  referrer_domain TEXT NOT NULL DEFAULT 'direct',
  views INTEGER NOT NULL DEFAULT 1 CHECK (views >= 1),
  first_seen_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  last_seen_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (site, path, day, visitor_hash)
);

CREATE INDEX IF NOT EXISTS idx_audience_visitors_day_site
  ON audience_visitors (day DESC, site);

CREATE INDEX IF NOT EXISTS idx_audience_visitors_path_day
  ON audience_visitors (site, path, day DESC);
