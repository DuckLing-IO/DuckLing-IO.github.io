const JSON_HEADERS = { 'Content-Type': 'application/json; charset=utf-8' };
const CACHE_TTL_MS = 60 * 60 * 1000;
const certCache = new Map();

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    try {
      if (request.method === 'OPTIONS') return handleOptions(request, env);

      if (url.pathname === '/api/health' && request.method === 'GET') {
        return json({ ok: true, service: 'duckling-traffic', version: 1 });
      }

      if (url.pathname.startsWith('/counter/')) {
        return handleLegacyCounter(request, env, url);
      }

      if (url.pathname === '/api/v1/views') {
        return handlePublicCounter(request, env, url);
      }

      if (url.pathname.startsWith('/api/admin/')) {
        const identity = await requireAdmin(request, env, url);
        if (identity instanceof Response) return identity;
        return handleAdminApi(request, env, url, identity);
      }

      if (url.pathname === '/') return Response.redirect(`${url.origin}/admin/`, 302);

      if (url.pathname === '/admin') return Response.redirect(`${url.origin}/admin/`, 302);

      if (url.pathname.startsWith('/admin/')) {
        const identity = await requireAdmin(request, env, url);
        if (identity instanceof Response) return identity;
        return env.ASSETS.fetch(request);
      }

      return env.ASSETS.fetch(request);
    } catch (error) {
      console.error('traffic worker failure', error);
      return json({ error: '服务暂时不可用', code: 'INTERNAL_ERROR' }, 500);
    }
  },

  async scheduled(_controller, env, ctx) {
    ctx.waitUntil(pruneAudience(env));
  },
};

async function handleLegacyCounter(request, env, url) {
  if (!['GET', 'POST'].includes(request.method)) return methodNotAllowed(['GET', 'POST']);
  const cors = getCorsHeaders(request, env);
  if (cors instanceof Response) return cors;

  const rawSlug = url.pathname.slice('/counter/'.length).replace(/\/$/, '');
  if (!rawSlug) return json({ error: '缺少页面标识' }, 400, cors);

  const legacyKey = safeDecode(rawSlug);
  const page = legacyKey === 'site-views'
    ? { site: 'home', path: '/', title: 'DuckLing 首页', legacyKeys: ['site-views'] }
    : {
        site: 'blog',
        path: canonicalPath(`/post/${legacyKey}.html`),
        title: legacyKey,
        legacyKeys: unique([rawSlug, legacyKey]),
      };

  const views = request.method === 'POST'
    ? await incrementPage(env, page, request)
    : await readPage(env, page);

  return json({ slug: legacyKey, views, site: page.site, path: page.path }, 200, cors);
}

async function handlePublicCounter(request, env, url) {
  if (!['GET', 'POST'].includes(request.method)) return methodNotAllowed(['GET', 'POST']);
  const cors = getCorsHeaders(request, env);
  if (cors instanceof Response) return cors;

  let input;
  if (request.method === 'POST') {
    if (!request.headers.get('content-type')?.includes('application/json')) {
      return json({ error: '请求体必须是 JSON' }, 415, cors);
    }
    input = await request.json();
  } else {
    input = Object.fromEntries(url.searchParams);
  }

  const page = validatePage(input);
  if (page.error) return json({ error: page.error }, 400, cors);

  const views = request.method === 'POST'
    ? await incrementPage(env, page, request, input.referrer)
    : await readPage(env, page);

  return json({ views, site: page.site, path: page.path, title: page.title }, 200, cors);
}

async function incrementPage(env, page, request, clientReferrer = '') {
  const existing = await env.DB.prepare(
    'SELECT views FROM page_totals WHERE site = ?1 AND path = ?2'
  ).bind(page.site, page.path).first();

  const legacyBase = existing ? 0 : await readLegacyValue(env, page.legacyKeys || legacyKeysForPage(page));
  const day = dateKey(new Date(), env.TIME_ZONE || 'Asia/Shanghai');
  const audience = await buildAudienceProfile(request, env, day, clientReferrer);

  const statements = [
    env.DB.prepare(`
      INSERT INTO page_totals (site, path, title, views, created_at, updated_at)
      VALUES (?1, ?2, ?3, ?4, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
      ON CONFLICT(site, path) DO UPDATE SET
        title = CASE WHEN excluded.title <> '' THEN excluded.title ELSE page_totals.title END,
        views = page_totals.views + 1,
        updated_at = CURRENT_TIMESTAMP
      RETURNING views
    `).bind(page.site, page.path, page.title, legacyBase + 1),
    env.DB.prepare(`
      INSERT INTO page_daily (site, path, day, views)
      VALUES (?1, ?2, ?3, 1)
      ON CONFLICT(site, path, day) DO UPDATE SET views = page_daily.views + 1
    `).bind(page.site, page.path, day),
  ];

  if (audience) {
    if (audience.visitorHash) statements.push(env.DB.prepare(`
      INSERT INTO audience_visitors (
        site, path, day, visitor_hash, country, device, browser, os,
        referrer_domain, views, first_seen_at, last_seen_at
      )
      VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, 1, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
      ON CONFLICT(site, path, day, visitor_hash) DO UPDATE SET
        views = audience_visitors.views + 1,
        country = CASE WHEN excluded.country <> 'XX' THEN excluded.country ELSE audience_visitors.country END,
        device = CASE WHEN excluded.device <> 'unknown' THEN excluded.device ELSE audience_visitors.device END,
        browser = CASE WHEN excluded.browser <> 'unknown' THEN excluded.browser ELSE audience_visitors.browser END,
        os = CASE WHEN excluded.os <> 'unknown' THEN excluded.os ELSE audience_visitors.os END,
        referrer_domain = CASE WHEN excluded.referrer_domain <> 'direct' THEN excluded.referrer_domain ELSE audience_visitors.referrer_domain END,
        last_seen_at = CURRENT_TIMESTAMP
    `).bind(
      page.site,
      page.path,
      day,
      audience.visitorHash,
      audience.country,
      audience.device,
      audience.browser,
      audience.os,
      audience.referrerDomain
    ));

    statements.push(env.DB.prepare(`
      INSERT INTO access_events (
        site, path, title, visited_at, ip_address, country, region, region_code,
        city, timezone, postal_code, asn, as_organization, colo,
        device, browser, os, referrer_domain
      )
      VALUES (
        ?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8,
        ?9, ?10, ?11, ?12, ?13, ?14,
        ?15, ?16, ?17, ?18
      )
    `).bind(
      page.site,
      page.path,
      page.title,
      new Date().toISOString(),
      audience.ipAddress,
      audience.country,
      audience.region,
      audience.regionCode,
      audience.city,
      audience.timezone,
      audience.postalCode,
      audience.asn,
      audience.asOrganization,
      audience.colo,
      audience.device,
      audience.browser,
      audience.os,
      audience.referrerDomain
    ));
  }

  const [totalResult] = await env.DB.batch(statements);

  return Number(totalResult.results?.[0]?.views || legacyBase + 1);
}

async function readPage(env, page) {
  const row = await env.DB.prepare(
    'SELECT views FROM page_totals WHERE site = ?1 AND path = ?2'
  ).bind(page.site, page.path).first();
  if (row) return Number(row.views || 0);
  return readLegacyValue(env, page.legacyKeys || legacyKeysForPage(page));
}

async function handleAdminApi(request, env, url, identity) {
  if (url.pathname === '/api/admin/summary' && request.method === 'GET') {
    return adminSummary(env, url, identity);
  }
  if (url.pathname === '/api/admin/pages' && request.method === 'GET') {
    return adminPages(env, url, identity);
  }
  if (url.pathname === '/api/admin/audience' && request.method === 'GET') {
    return adminAudience(env, url, identity);
  }
  if (url.pathname === '/api/admin/events' && request.method === 'GET') {
    return adminEvents(env, url, identity);
  }
  if (url.pathname === '/api/admin/export.csv' && request.method === 'GET') {
    return adminExport(env, url);
  }
  if (url.pathname === '/api/admin/migrate-legacy' && request.method === 'POST') {
    return migrateLegacy(env, request, identity);
  }
  return json({ error: '接口不存在' }, 404);
}

async function adminAudience(env, url, identity) {
  const site = normalizeSiteFilter(url.searchParams.get('site'));
  const days = clampInteger(url.searchParams.get('days'), 30, 7, 365);
  const timeZone = env.TIME_ZONE || 'Asia/Shanghai';
  const today = dateKey(new Date(), timeZone);
  const start = shiftDateKey(today, -(days - 1));
  const filters = ['day >= ?1'];
  const bindings = [start];

  if (site !== 'all') {
    bindings.push(site);
    filters.push(`site = ?${bindings.length}`);
  }

  const requestedPath = canonicalPath(url.searchParams.get('path') || '');
  if (requestedPath) {
    bindings.push(requestedPath);
    filters.push(`path = ?${bindings.length}`);
  }

  const where = filters.join(' AND ');
  const todayBindings = [...bindings, today];
  const todayMarker = `?${todayBindings.length}`;
  const [metrics, todayVisitors, periodViews, trend, countries, devices, browsers, operatingSystems, referrers] = await Promise.all([
    env.DB.prepare(`
      SELECT
        COUNT(DISTINCT day || ':' || visitor_hash) AS visitor_days,
        COALESCE(SUM(views), 0) AS tracked_views
      FROM audience_visitors
      WHERE ${where}
    `).bind(...bindings).first(),
    env.DB.prepare(`
      SELECT COUNT(DISTINCT visitor_hash) AS value
      FROM audience_visitors
      WHERE ${where} AND day = ${todayMarker}
    `).bind(...todayBindings).first(),
    audiencePeriodViews(env, site, requestedPath, start),
    env.DB.prepare(`
      SELECT day, SUM(views) AS views, COUNT(DISTINCT visitor_hash) AS visitors
      FROM audience_visitors
      WHERE ${where}
      GROUP BY day
      ORDER BY day
    `).bind(...bindings).all(),
    audienceBreakdown(env, 'country', where, bindings),
    audienceBreakdown(env, 'device', where, bindings),
    audienceBreakdown(env, 'browser', where, bindings),
    audienceBreakdown(env, 'os', where, bindings),
    audienceBreakdown(env, 'referrer_domain', where, bindings),
  ]);

  const trackedViews = Number(metrics?.tracked_views || 0);
  const totalPeriodViews = Number(periodViews?.value || 0);

  return json({
    identity: { email: identity.email },
    filter: { site, path: requestedPath || null, days, timeZone },
    metrics: {
      todayVisitors: Number(todayVisitors?.value || 0),
      visitorDays: Number(metrics?.visitor_days || 0),
      trackedViews,
      coverage: totalPeriodViews > 0 ? Math.min(100, Math.round((trackedViews / totalPeriodViews) * 100)) : 0,
    },
    trend: fillAudienceTrend(trend.results || [], start, today),
    breakdowns: {
      countries: countries.results || [],
      devices: devices.results || [],
      browsers: browsers.results || [],
      operatingSystems: operatingSystems.results || [],
      referrers: referrers.results || [],
    },
    privacy: {
      visitorScope: 'daily',
      retentionDays: clampInteger(env.AUDIENCE_RETENTION_DAYS, 90, 7, 365),
      rawIpStored: true,
      rawEventRetentionDays: clampInteger(env.RAW_EVENT_RETENTION_DAYS, 30, 1, 90),
      fullUserAgentStored: false,
    },
    generatedAt: new Date().toISOString(),
  });
}

function audienceBreakdown(env, column, where, bindings) {
  const allowed = new Set(['country', 'device', 'browser', 'os', 'referrer_domain']);
  if (!allowed.has(column)) throw new Error('Invalid audience dimension');
  return env.DB.prepare(`
    SELECT ${column} AS label,
      SUM(views) AS views,
      COUNT(DISTINCT day || ':' || visitor_hash) AS visitors
    FROM audience_visitors
    WHERE ${where}
    GROUP BY ${column}
    ORDER BY views DESC, visitors DESC
    LIMIT 8
  `).bind(...bindings).all();
}

function audiencePeriodViews(env, site, path, start) {
  const filters = ['day >= ?1'];
  const bindings = [start];
  if (site !== 'all') {
    bindings.push(site);
    filters.push(`site = ?${bindings.length}`);
  }
  if (path) {
    bindings.push(path);
    filters.push(`path = ?${bindings.length}`);
  }
  return env.DB.prepare(`SELECT COALESCE(SUM(views), 0) AS value FROM page_daily WHERE ${filters.join(' AND ')}`).bind(...bindings).first();
}

async function adminEvents(env, url, identity) {
  const site = normalizeSiteFilter(url.searchParams.get('site'));
  const query = cleanText(url.searchParams.get('q') || '', 100);
  const before = clampInteger(url.searchParams.get('before'), 0, 0, Number.MAX_SAFE_INTEGER);
  const limit = clampInteger(url.searchParams.get('limit'), 40, 1, 100);
  const filters = [];
  const bindings = [];

  if (site !== 'all') {
    bindings.push(site);
    filters.push(`site = ?${bindings.length}`);
  }
  if (before > 0) {
    bindings.push(before);
    filters.push(`id < ?${bindings.length}`);
  }
  if (query) {
    bindings.push(`%${query}%`);
    const marker = `?${bindings.length}`;
    filters.push(`(
      ip_address LIKE ${marker} OR path LIKE ${marker} OR title LIKE ${marker}
      OR country LIKE ${marker} OR region LIKE ${marker} OR city LIKE ${marker}
      OR as_organization LIKE ${marker} OR referrer_domain LIKE ${marker}
    )`);
  }

  const where = filters.length ? `WHERE ${filters.join(' AND ')}` : '';
  bindings.push(limit + 1);
  const result = await env.DB.prepare(`
    SELECT
      id, site, path, title, visited_at, ip_address, country, region, region_code,
      city, timezone, postal_code, asn, as_organization, colo,
      device, browser, os, referrer_domain
    FROM access_events
    ${where}
    ORDER BY id DESC
    LIMIT ?${bindings.length}
  `).bind(...bindings).all();

  const rows = result.results || [];
  const hasMore = rows.length > limit;
  const events = hasMore ? rows.slice(0, limit) : rows;

  return json({
    identity: { email: identity.email },
    filter: { site, query: query || null, limit },
    events,
    nextCursor: hasMore ? Number(events.at(-1)?.id || 0) : null,
    retentionDays: clampInteger(env.RAW_EVENT_RETENTION_DAYS, 30, 1, 90),
    generatedAt: new Date().toISOString(),
  });
}

async function adminSummary(env, url, identity) {
  const site = normalizeSiteFilter(url.searchParams.get('site'));
  const days = clampInteger(url.searchParams.get('days'), 30, 7, 365);
  const timeZone = env.TIME_ZONE || 'Asia/Shanghai';
  const today = dateKey(new Date(), timeZone);
  const yesterday = shiftDateKey(today, -1);
  const start = shiftDateKey(today, -(days - 1));
  const siteSql = site === 'all' ? '1 = 1' : 'site = ?1';
  const siteBindings = site === 'all' ? [] : [site];

  const [total, todayViews, yesterdayViews, pageCount, trend, topPages] = await Promise.all([
    env.DB.prepare(`SELECT COALESCE(SUM(views), 0) AS value FROM page_totals WHERE ${siteSql}`).bind(...siteBindings).first(),
    env.DB.prepare(`SELECT COALESCE(SUM(views), 0) AS value FROM page_daily WHERE ${siteSql} AND day = ?${siteBindings.length + 1}`).bind(...siteBindings, today).first(),
    env.DB.prepare(`SELECT COALESCE(SUM(views), 0) AS value FROM page_daily WHERE ${siteSql} AND day = ?${siteBindings.length + 1}`).bind(...siteBindings, yesterday).first(),
    env.DB.prepare(`SELECT COUNT(*) AS value FROM page_totals WHERE ${siteSql}`).bind(...siteBindings).first(),
    env.DB.prepare(`SELECT day, SUM(views) AS views FROM page_daily WHERE ${siteSql} AND day >= ?${siteBindings.length + 1} GROUP BY day ORDER BY day`).bind(...siteBindings, start).all(),
    env.DB.prepare(`SELECT site, path, title, views, updated_at FROM page_totals WHERE ${siteSql} ORDER BY views DESC, updated_at DESC LIMIT 8`).bind(...siteBindings).all(),
  ]);

  return json({
    identity: { email: identity.email },
    filter: { site, days, timeZone },
    metrics: {
      total: Number(total?.value || 0),
      today: Number(todayViews?.value || 0),
      yesterday: Number(yesterdayViews?.value || 0),
      pages: Number(pageCount?.value || 0),
    },
    trend: fillTrend(trend.results || [], start, today),
    topPages: topPages.results || [],
    generatedAt: new Date().toISOString(),
  });
}

async function adminPages(env, url, identity) {
  const site = normalizeSiteFilter(url.searchParams.get('site'));
  const query = String(url.searchParams.get('q') || '').trim().slice(0, 80);
  const limit = clampInteger(url.searchParams.get('limit'), 100, 1, 250);
  const filters = [];
  const bindings = [];

  if (site !== 'all') {
    bindings.push(site);
    filters.push(`site = ?${bindings.length}`);
  }
  if (query) {
    bindings.push(`%${query}%`);
    const marker = `?${bindings.length}`;
    filters.push(`(title LIKE ${marker} OR path LIKE ${marker})`);
  }

  const where = filters.length ? `WHERE ${filters.join(' AND ')}` : '';
  bindings.push(limit);
  const result = await env.DB.prepare(`
    SELECT site, path, title, views, created_at, updated_at
    FROM page_totals
    ${where}
    ORDER BY views DESC, updated_at DESC
    LIMIT ?${bindings.length}
  `).bind(...bindings).all();

  return json({ identity: { email: identity.email }, pages: result.results || [] });
}

async function adminExport(env, url) {
  const site = normalizeSiteFilter(url.searchParams.get('site'));
  const result = site === 'all'
    ? await env.DB.prepare('SELECT site, path, title, views, created_at, updated_at FROM page_totals ORDER BY views DESC LIMIT 10000').all()
    : await env.DB.prepare('SELECT site, path, title, views, created_at, updated_at FROM page_totals WHERE site = ?1 ORDER BY views DESC LIMIT 10000').bind(site).all();
  const rows = [['site', 'path', 'title', 'views', 'created_at', 'updated_at'], ...(result.results || []).map((row) => [row.site, row.path, row.title, row.views, row.created_at, row.updated_at])];
  const csv = `\uFEFF${rows.map((row) => row.map(csvCell).join(',')).join('\n')}`;
  return new Response(csv, {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="duckling-traffic-${dateKey(new Date(), env.TIME_ZONE || 'Asia/Shanghai')}.csv"`,
      'Cache-Control': 'no-store',
    },
  });
}

async function migrateLegacy(env, request, identity) {
  if (!env.LEGACY_VIEW_COUNTS) return json({ error: '没有配置旧 KV 绑定' }, 400);
  const body = await request.json().catch(() => ({}));
  const cursor = typeof body.cursor === 'string' ? body.cursor : undefined;
  const list = await env.LEGACY_VIEW_COUNTS.list({ cursor, limit: 100 });
  let imported = 0;

  for (const item of list.keys) {
    const value = Number.parseInt(await env.LEGACY_VIEW_COUNTS.get(item.name) || '0', 10);
    if (!Number.isFinite(value) || value < 0) continue;
    const page = legacyKeyToPage(item.name);
    await env.DB.prepare(`
      INSERT INTO page_totals (site, path, title, views, created_at, updated_at)
      VALUES (?1, ?2, ?3, ?4, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
      ON CONFLICT(site, path) DO UPDATE SET
        title = CASE WHEN page_totals.title = '' THEN excluded.title ELSE page_totals.title END,
        views = MAX(page_totals.views, excluded.views),
        updated_at = CURRENT_TIMESTAMP
    `).bind(page.site, page.path, page.title, value).run();
    imported += 1;
  }

  console.log(`legacy migration by ${identity.email}: ${imported} keys`);
  return json({ imported, done: list.list_complete, cursor: list.list_complete ? null : list.cursor });
}

function validatePage(input = {}) {
  const site = String(input.site || '').trim().toLowerCase();
  if (!['home', 'blog'].includes(site)) return { error: 'site 只能是 home 或 blog' };
  const path = canonicalPath(input.path || (site === 'home' ? '/' : ''));
  if (!path || path.length > 512) return { error: '页面路径无效' };
  const title = cleanText(input.title || '', 160);
  return { site, path, title };
}

export function canonicalPath(value) {
  const raw = String(value || '').trim();
  const decoded = safeDecode(raw.split(/[?#]/, 1)[0]);
  if (!decoded) return '';
  const pathOnly = decoded.replace(/\/{2,}/g, '/');
  const leading = pathOnly.startsWith('/') ? pathOnly : `/${pathOnly}`;
  if (leading === '/') return '/';
  return leading.replace(/\/$/, '');
}

export function legacyKeyToPage(key) {
  const decoded = safeDecode(String(key || ''));
  if (decoded === 'site-views') return { site: 'home', path: '/', title: 'DuckLing 首页' };
  return { site: 'blog', path: canonicalPath(`/post/${decoded}.html`), title: decoded };
}

function legacyKeysForPage(page) {
  if (page.site === 'home' && page.path === '/') return ['site-views'];
  const match = page.path.match(/^\/post\/(.+)\.html$/);
  if (!match) return [];
  return unique([match[1], encodeURIComponent(match[1])]);
}

async function readLegacyValue(env, keys) {
  if (!env.LEGACY_VIEW_COUNTS) return 0;
  for (const key of unique(keys || [])) {
    const value = await env.LEGACY_VIEW_COUNTS.get(key);
    if (value !== null) return Math.max(0, Number.parseInt(value, 10) || 0);
  }
  return 0;
}

function getCorsHeaders(request, env) {
  const origin = request.headers.get('Origin');
  const allowed = new Set(String(env.ALLOWED_ORIGINS || '').split(',').map((item) => item.trim()).filter(Boolean));
  if (origin && !allowed.has(origin) && !isLocalOrigin(origin)) {
    return json({ error: '来源不在允许列表中' }, 403);
  }
  return {
    'Access-Control-Allow-Origin': origin || '*',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Accept',
    'Access-Control-Max-Age': '86400',
    Vary: 'Origin',
  };
}

async function buildAudienceProfile(request, env, day, clientReferrer = '') {
  const key = String(env.VISITOR_HASH_KEY || '').trim();
  const ip = normalizeIpAddress(request.headers.get('CF-Connecting-IP') || '');
  const userAgent = request.headers.get('User-Agent') || '';
  if (!ip || isLikelyBot(userAgent)) return null;
  const cf = request.cf || {};

  return {
    visitorHash: key ? await hmacHex(key, `${day}\n${ip}\n${userAgent.slice(0, 512)}`) : null,
    ipAddress: ip,
    country: normalizeCountry(cf.country || request.headers.get('CF-IPCountry')),
    region: cleanText(cf.region || '', 120),
    regionCode: cleanText(cf.regionCode || '', 32),
    city: cleanText(cf.city || '', 120),
    timezone: cleanText(cf.timezone || '', 80),
    postalCode: cleanText(cf.postalCode || '', 32),
    asn: Number.isFinite(Number(cf.asn)) ? Number(cf.asn) : null,
    asOrganization: cleanText(cf.asOrganization || '', 160),
    colo: cleanText(cf.colo || '', 12),
    device: classifyDevice(userAgent),
    browser: classifyBrowser(userAgent),
    os: classifyOperatingSystem(userAgent),
    referrerDomain: normalizeReferrerDomain(clientReferrer),
  };
}

export function normalizeIpAddress(value) {
  const ip = String(value || '').trim();
  if (!ip || ip.length > 64 || /[^0-9a-fA-F:.]/.test(ip)) return '';
  return ip;
}

async function hmacHex(key, value) {
  const cryptoKey = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(key),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const signature = await crypto.subtle.sign('HMAC', cryptoKey, new TextEncoder().encode(value));
  return [...new Uint8Array(signature)].map((byte) => byte.toString(16).padStart(2, '0')).join('').slice(0, 32);
}

export function normalizeCountry(value) {
  const country = String(value || '').trim().toUpperCase();
  return /^[A-Z]{2}$/.test(country) ? country : 'XX';
}

export function classifyDevice(userAgent) {
  const ua = String(userAgent || '');
  if (!ua) return 'unknown';
  if (isLikelyBot(ua)) return 'bot';
  if (/iPad|Tablet|PlayBook|Silk/i.test(ua) || (/Android/i.test(ua) && !/Mobile/i.test(ua))) return 'tablet';
  if (/Mobi|Android|iPhone|iPod|Windows Phone/i.test(ua)) return 'mobile';
  return 'desktop';
}

export function classifyBrowser(userAgent) {
  const ua = String(userAgent || '');
  if (!ua) return 'unknown';
  if (/SamsungBrowser\//i.test(ua)) return 'Samsung Internet';
  if (/EdgA?\//i.test(ua)) return 'Edge';
  if (/OPR\//i.test(ua)) return 'Opera';
  if (/FxiOS\/|Firefox\//i.test(ua)) return 'Firefox';
  if (/CriOS\/|Chrome\//i.test(ua)) return 'Chrome';
  if (/Safari\//i.test(ua) && /Version\//i.test(ua)) return 'Safari';
  return 'Other';
}

export function classifyOperatingSystem(userAgent) {
  const ua = String(userAgent || '');
  if (!ua) return 'unknown';
  if (/Android/i.test(ua)) return 'Android';
  if (/iPhone|iPad|iPod/i.test(ua)) return 'iOS';
  if (/Windows NT/i.test(ua)) return 'Windows';
  if (/Mac OS X|Macintosh/i.test(ua)) return 'macOS';
  if (/Linux|X11/i.test(ua)) return 'Linux';
  return 'Other';
}

export function normalizeReferrerDomain(value) {
  const raw = String(value || '').trim();
  if (!raw) return 'direct';
  try {
    const hostname = new URL(raw).hostname.toLowerCase().replace(/^www\./, '');
    if (!hostname) return 'direct';
    if (hostname === 'duckee.top' || hostname.endsWith('.duckee.top')) return 'internal';
    return cleanText(hostname, 120) || 'direct';
  } catch {
    return 'direct';
  }
}

function isLikelyBot(userAgent) {
  return /bot|crawler|spider|headless|lighthouse|preview|slurp|bingpreview|facebookexternalhit/i.test(String(userAgent || ''));
}

async function pruneAudience(env) {
  const audienceDays = clampInteger(env.AUDIENCE_RETENTION_DAYS, 90, 7, 365);
  const eventDays = clampInteger(env.RAW_EVENT_RETENTION_DAYS, 30, 1, 90);
  const audienceCutoff = shiftDateKey(dateKey(new Date(), env.TIME_ZONE || 'Asia/Shanghai'), -audienceDays);
  const eventCutoff = new Date(Date.now() - eventDays * 86400000).toISOString();
  await env.DB.batch([
    env.DB.prepare('DELETE FROM audience_visitors WHERE day < ?1').bind(audienceCutoff),
    env.DB.prepare('DELETE FROM access_events WHERE visited_at < ?1').bind(eventCutoff),
  ]);
}

function handleOptions(request, env) {
  const cors = getCorsHeaders(request, env);
  return cors instanceof Response ? cors : new Response(null, { status: 204, headers: cors });
}

async function requireAdmin(request, env, url) {
  if (env.LOCAL_ADMIN_BYPASS === 'true' || ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname)) {
    return { email: 'local-preview' };
  }

  const config = [env.ACCESS_TEAM_DOMAIN, env.ACCESS_AUD, env.ADMIN_EMAILS];
  if (config.some((value) => !value || String(value).startsWith('REPLACE_WITH_'))) {
    return json({ error: '后台身份验证尚未配置', code: 'ACCESS_NOT_CONFIGURED' }, 503);
  }

  const token = request.headers.get('Cf-Access-Jwt-Assertion');
  if (!token) return json({ error: '需要登录管理后台', code: 'AUTH_REQUIRED' }, 401);

  try {
    const payload = await verifyAccessJwt(token, env);
    const email = String(payload.email || '').toLowerCase();
    const allowed = new Set(String(env.ADMIN_EMAILS).split(',').map((item) => item.trim().toLowerCase()).filter(Boolean));
    if (!email || !allowed.has(email)) return json({ error: '当前账号没有管理权限', code: 'FORBIDDEN' }, 403);
    return { email };
  } catch (error) {
    console.warn('Access JWT rejected', error);
    return json({ error: '登录状态无效或已经过期', code: 'INVALID_TOKEN' }, 401);
  }
}

async function verifyAccessJwt(token, env) {
  const parts = token.split('.');
  if (parts.length !== 3) throw new Error('Malformed JWT');
  const header = JSON.parse(base64UrlText(parts[0]));
  const payload = JSON.parse(base64UrlText(parts[1]));
  if (header.alg !== 'RS256' || !header.kid) throw new Error('Unsupported JWT');

  const teamDomain = String(env.ACCESS_TEAM_DOMAIN).replace(/^https?:\/\//, '').replace(/\/$/, '');
  const keys = await getAccessKeys(teamDomain);
  const jwk = keys.find((key) => key.kid === header.kid);
  if (!jwk) throw new Error('Unknown signing key');

  const publicKey = await crypto.subtle.importKey('jwk', jwk, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']);
  const valid = await crypto.subtle.verify(
    'RSASSA-PKCS1-v1_5',
    publicKey,
    base64UrlBytes(parts[2]),
    new TextEncoder().encode(`${parts[0]}.${parts[1]}`)
  );
  if (!valid) throw new Error('Invalid signature');

  const now = Math.floor(Date.now() / 1000);
  if (!payload.exp || payload.exp <= now || (payload.nbf && payload.nbf > now + 30)) throw new Error('Expired JWT');
  const audience = Array.isArray(payload.aud) ? payload.aud : [payload.aud];
  if (!audience.includes(env.ACCESS_AUD)) throw new Error('Invalid audience');
  if (payload.iss !== `https://${teamDomain}`) throw new Error('Invalid issuer');
  return payload;
}

async function getAccessKeys(teamDomain) {
  const cached = certCache.get(teamDomain);
  if (cached && cached.expires > Date.now()) return cached.keys;
  const response = await fetch(`https://${teamDomain}/cdn-cgi/access/certs`);
  if (!response.ok) throw new Error('Unable to load Access certificates');
  const data = await response.json();
  const keys = Array.isArray(data.keys) ? data.keys : [];
  certCache.set(teamDomain, { keys, expires: Date.now() + CACHE_TTL_MS });
  return keys;
}

function normalizeSiteFilter(value) {
  return ['home', 'blog'].includes(value) ? value : 'all';
}

function fillTrend(rows, start, end) {
  const lookup = new Map(rows.map((row) => [row.day, Number(row.views || 0)]));
  const output = [];
  for (let cursor = start; cursor <= end; cursor = shiftDateKey(cursor, 1)) {
    output.push({ day: cursor, views: lookup.get(cursor) || 0 });
  }
  return output;
}

function fillAudienceTrend(rows, start, end) {
  const lookup = new Map(rows.map((row) => [row.day, {
    views: Number(row.views || 0),
    visitors: Number(row.visitors || 0),
  }]));
  const output = [];
  for (let cursor = start; cursor <= end; cursor = shiftDateKey(cursor, 1)) {
    output.push({ day: cursor, ...(lookup.get(cursor) || { views: 0, visitors: 0 }) });
  }
  return output;
}

export function dateKey(date, timeZone = 'Asia/Shanghai') {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date);
  const value = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return `${value.year}-${value.month}-${value.day}`;
}

function shiftDateKey(key, delta) {
  const date = new Date(`${key}T12:00:00Z`);
  date.setUTCDate(date.getUTCDate() + delta);
  return date.toISOString().slice(0, 10);
}

function cleanText(value, maxLength) {
  return String(value).replace(/[\u0000-\u001F\u007F]/g, '').trim().slice(0, maxLength);
}

function safeDecode(value) {
  try { return decodeURIComponent(value); } catch { return value; }
}

function unique(values) {
  return [...new Set(values.filter(Boolean))];
}

function clampInteger(value, fallback, min, max) {
  const number = Number.parseInt(value, 10);
  return Number.isFinite(number) ? Math.min(max, Math.max(min, number)) : fallback;
}

function isLocalOrigin(origin) {
  try { return ['localhost', '127.0.0.1', '[::1]'].includes(new URL(origin).hostname); } catch { return false; }
}

function csvCell(value) {
  return `"${String(value ?? '').replace(/"/g, '""')}"`;
}

function base64UrlText(value) {
  return new TextDecoder().decode(base64UrlBytes(value));
}

function base64UrlBytes(value) {
  const normalized = value.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(value.length / 4) * 4, '=');
  const binary = atob(normalized);
  return Uint8Array.from(binary, (char) => char.charCodeAt(0));
}

function methodNotAllowed(methods) {
  return json({ error: '请求方法不支持' }, 405, { Allow: methods.join(', ') });
}

function json(body, status = 200, headers = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...JSON_HEADERS, 'Cache-Control': 'no-store', ...headers },
  });
}
