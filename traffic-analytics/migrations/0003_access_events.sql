CREATE TABLE IF NOT EXISTS access_events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  site TEXT NOT NULL,
  path TEXT NOT NULL,
  title TEXT NOT NULL DEFAULT '',
  visited_at TEXT NOT NULL,
  ip_address TEXT NOT NULL,
  country TEXT NOT NULL DEFAULT 'XX',
  region TEXT NOT NULL DEFAULT '',
  region_code TEXT NOT NULL DEFAULT '',
  city TEXT NOT NULL DEFAULT '',
  timezone TEXT NOT NULL DEFAULT '',
  postal_code TEXT NOT NULL DEFAULT '',
  asn INTEGER,
  as_organization TEXT NOT NULL DEFAULT '',
  colo TEXT NOT NULL DEFAULT '',
  device TEXT NOT NULL DEFAULT 'unknown',
  browser TEXT NOT NULL DEFAULT 'unknown',
  os TEXT NOT NULL DEFAULT 'unknown',
  referrer_domain TEXT NOT NULL DEFAULT 'direct'
);

CREATE INDEX IF NOT EXISTS idx_access_events_visited_at
  ON access_events (visited_at DESC);

CREATE INDEX IF NOT EXISTS idx_access_events_site_id
  ON access_events (site, id DESC);

CREATE INDEX IF NOT EXISTS idx_access_events_path_id
  ON access_events (site, path, id DESC);

