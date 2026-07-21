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
    ? await incrementPage(env, page)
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
    ? await incrementPage(env, page)
    : await readPage(env, page);

  return json({ views, site: page.site, path: page.path, title: page.title }, 200, cors);
}

async function incrementPage(env, page) {
  const existing = await env.DB.prepare(
    'SELECT views FROM page_totals WHERE site = ?1 AND path = ?2'
  ).bind(page.site, page.path).first();

  const legacyBase = existing ? 0 : await readLegacyValue(env, page.legacyKeys || legacyKeysForPage(page));
  const day = dateKey(new Date(), env.TIME_ZONE || 'Asia/Shanghai');

  const [totalResult] = await env.DB.batch([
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
  ]);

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
  if (url.pathname === '/api/admin/export.csv' && request.method === 'GET') {
    return adminExport(env, url);
  }
  if (url.pathname === '/api/admin/migrate-legacy' && request.method === 'POST') {
    return migrateLegacy(env, request, identity);
  }
  return json({ error: '接口不存在' }, 404);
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
