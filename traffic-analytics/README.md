# DuckLing 流量统计

该目录是 `www.duckee.top` 与 `blog.duckee.top` 的统一流量统计系统。它替代原来的 KV 自增 Worker，但继续兼容 `/counter/:slug`，因此可以先部署 Worker，再逐步更新两个静态网站。

## 包含的功能

- D1 原子累计首页与每篇文章的访问量。
- 按 Asia/Shanghai 自然日保存每日访问量。
- 兼容旧 KV 计数，并支持后台一键导入。
- `/admin/` 管理后台：总览、趋势、文章排行、搜索、站点筛选、CSV 导出。
- 受保护的“访问流”侧栏：按时间查看 IP、页面、近似地区、网络与设备分类，并支持筛选和分页。
- 原始访问明细 30 天自动删除，匿名访客汇总保留 90 天；不保存完整 User-Agent、精确经纬度和完整来源地址。
- Cloudflare Access JWT 签名校验与管理员邮箱白名单。
- 公开 API 来源白名单。

## 目录

```text
traffic-analytics/
├─ migrations/       D1 数据库结构
├─ public/admin/      管理后台静态文件
├─ seed/              仅用于本地界面预览的示例数据
├─ src/index.js       Worker、公开 API 与后台 API
├─ tests/             不依赖第三方库的基础测试
└─ wrangler.toml      Cloudflare 部署配置
```

## API

### 记录一次访问

```http
POST /api/v1/views
Content-Type: application/json

{"site":"blog","path":"/post/example.html","title":"文章标题"}
```

### 读取但不增加

```http
GET /api/v1/views?site=blog&path=/post/example.html
```

旧的 `GET|POST /counter/site-views` 和 `GET|POST /counter/:article` 仍然可用。

## 首次部署

生产部署会修改线上统计，请在功能分支确认后按顺序执行。

1. 在 Cloudflare 创建 D1：

   ```powershell
   npx wrangler d1 create duckling-traffic
   ```

2. 将命令返回的 `database_id` 写入 `wrangler.toml`，替换全零占位值。

3. 在 Cloudflare Zero Trust 创建一个 Self-hosted Access 应用，并为同一应用添加两个受保护路径：

   - `views.duckee.top/admin/*`
   - `views.duckee.top/api/admin/*`

   Allow 策略只填写你的登录邮箱。将 Access 的 Team domain、Application AUD 和邮箱分别填入 `ACCESS_TEAM_DOMAIN`、`ACCESS_AUD`、`ADMIN_EMAILS`。

   原始访问明细只通过 `/api/admin/events` 返回，因此必须确保该路径包含在 `views.duckee.top/api/admin/*` 的保护范围内。

4. 应用远程数据库迁移：

   ```powershell
   npm run db:migrate:remote
   ```

   再生成一个随机密钥用于每日匿名访客标识，并写入 Worker secret：

   ```powershell
   npx wrangler secret put VISITOR_HASH_KEY
   ```

5. 先部署 Worker：

   ```powershell
   npm run check
   npm run deploy:dry
   npm run deploy
   ```

6. 登录 `https://views.duckee.top/admin/`，点击“导入旧计数”。旧 KV 不会被删除，可暂时作为回退。

7. 确认后台数字正确后，再发布 `DuckLing-Blog/index.html` 与 `blogweb/view-counter.js`。

## 数据范围与保留期限

- `access_events` 保存每次访问的 IP、页面、UTC 时间，以及 Cloudflare 提供的近似地区、ASN、网络组织和边缘节点；默认保留 30 天。
- `audience_visitors` 只保存按日轮换的 HMAC 标识与汇总维度；默认保留 90 天。
- `page_totals` 与 `page_daily` 用于累计和趋势，不包含 IP。
- 定时任务每天清理过期的原始明细和匿名访客记录。公开页面不能读取这些明细，`/admin/*` 与 `/api/admin/*` 必须由 Cloudflare Access 保护。
- 静态站点需提供清晰的访客数据说明；当前入口为 `https://www.duckee.top/privacy.html`。

## 本地检查

```powershell
npm install
npm run db:migrate:local
npx wrangler d1 execute duckling-traffic --local --file seed/demo.sql
npx wrangler dev --local --var LOCAL_ADMIN_BYPASS:true
```

打开 `http://127.0.0.1:8787/admin/`。`LOCAL_ADMIN_BYPASS` 只通过本地命令传入，生产配置中没有该开关。

## 回滚

如果新 Worker 出现异常，可以重新部署 `blogweb/view-counter/` 中的旧 KV Worker。D1 与 KV 均不会在部署或导入过程中被删除。回滚后，两个静态站点也需要临时恢复为旧 `/counter/...` 地址。
