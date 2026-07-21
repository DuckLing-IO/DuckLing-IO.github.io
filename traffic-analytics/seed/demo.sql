INSERT INTO page_totals (site, path, title, views) VALUES
  ('home', '/', 'DuckLing 首页', 195),
  ('blog', '/post/MySQL-索引.html', 'MySQL 索引', 148),
  ('blog', '/post/竞赛常用模板.html', '竞赛常用模板', 121),
  ('blog', '/post/Kruskal算法求最小生成树.html', 'Kruskal 算法求最小生成树', 96),
  ('blog', '/post/HTTP常见响应状态码.html', 'HTTP 常见响应状态码', 82),
  ('blog', '/post/SpringBoot-AOP.html', 'SpringBoot AOP', 74),
  ('blog', '/post/利用序列自动机去重子串.html', '利用序列自动机去重子串', 57),
  ('blog', '/post/P1101_单词方阵.html', 'P1101 单词方阵', 41)
ON CONFLICT(site, path) DO UPDATE SET title = excluded.title, views = excluded.views;

INSERT INTO page_daily (site, path, day, views) VALUES
  ('home', '/', '2026-07-08', 7), ('blog', '/post/MySQL-索引.html', '2026-07-08', 3),
  ('home', '/', '2026-07-09', 5), ('blog', '/post/竞赛常用模板.html', '2026-07-09', 4),
  ('home', '/', '2026-07-10', 9), ('blog', '/post/Kruskal算法求最小生成树.html', '2026-07-10', 2),
  ('home', '/', '2026-07-11', 6), ('blog', '/post/MySQL-索引.html', '2026-07-11', 5),
  ('home', '/', '2026-07-12', 12), ('blog', '/post/HTTP常见响应状态码.html', '2026-07-12', 4),
  ('home', '/', '2026-07-13', 8), ('blog', '/post/SpringBoot-AOP.html', '2026-07-13', 3),
  ('home', '/', '2026-07-14', 14), ('blog', '/post/竞赛常用模板.html', '2026-07-14', 6),
  ('home', '/', '2026-07-15', 10), ('blog', '/post/MySQL-索引.html', '2026-07-15', 4),
  ('home', '/', '2026-07-16', 16), ('blog', '/post/Kruskal算法求最小生成树.html', '2026-07-16', 5),
  ('home', '/', '2026-07-17', 13), ('blog', '/post/利用序列自动机去重子串.html', '2026-07-17', 3),
  ('home', '/', '2026-07-18', 18), ('blog', '/post/竞赛常用模板.html', '2026-07-18', 7),
  ('home', '/', '2026-07-19', 15), ('blog', '/post/HTTP常见响应状态码.html', '2026-07-19', 5),
  ('home', '/', '2026-07-20', 21), ('blog', '/post/MySQL-索引.html', '2026-07-20', 8),
  ('home', '/', '2026-07-21', 11), ('blog', '/post/SpringBoot-AOP.html', '2026-07-21', 4)
ON CONFLICT(site, path, day) DO UPDATE SET views = excluded.views;

INSERT INTO access_events (
  site, path, title, visited_at, ip_address, country, region, region_code,
  city, timezone, postal_code, asn, as_organization, colo,
  device, browser, os, referrer_domain
) VALUES
  ('home', '/', 'DuckLing 首页', '2026-07-21T10:42:18.000Z', '203.0.113.24', 'CN', 'Shanghai', 'SH', 'Shanghai', 'Asia/Shanghai', '200000', 4134, 'CHINANET-BACKBONE', 'SJC', 'mobile', 'Safari', 'iOS', 'direct'),
  ('blog', '/post/MySQL-索引.html', 'MySQL 索引', '2026-07-21T09:18:06.000Z', '2001:db8::18', 'CN', 'Guangdong', 'GD', 'Shenzhen', 'Asia/Shanghai', '518000', 4837, 'CHINA UNICOM China169 Backbone', 'HKG', 'desktop', 'Chrome', 'Windows', 'baidu.com'),
  ('blog', '/post/竞赛常用模板.html', '竞赛常用模板', '2026-07-21T08:03:41.000Z', '198.51.100.67', 'SG', '', '', 'Singapore', 'Asia/Singapore', '018989', 13335, 'Cloudflare, Inc.', 'SIN', 'tablet', 'Safari', 'iOS', 'internal'),
  ('home', '/', 'DuckLing 首页', '2026-07-20T23:47:12.000Z', '192.0.2.91', 'JP', 'Tokyo', '13', 'Tokyo', 'Asia/Tokyo', '100-0001', 2516, 'KDDI CORPORATION', 'NRT', 'desktop', 'Firefox', 'Linux', 'github.com');
