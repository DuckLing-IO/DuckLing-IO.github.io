const initialParams = new URLSearchParams(window.location.search);
const initialSite = ['home', 'blog'].includes(initialParams.get('site')) ? initialParams.get('site') : 'all';
const initialDays = [7, 30, 90, 365].includes(Number(initialParams.get('days'))) ? Number(initialParams.get('days')) : 30;

const state = {
  site: initialSite,
  days: initialDays,
  query: initialParams.get('q')?.slice(0, 80) || '',
  summary: null,
};

const elements = {
  notice: document.querySelector('#notice'),
  refresh: document.querySelector('#refreshButton'),
  range: document.querySelector('#rangeSelect'),
  ranking: document.querySelector('#rankingList'),
  rows: document.querySelector('#pageRows'),
  tableEmpty: document.querySelector('#tableEmpty'),
  chartEmpty: document.querySelector('#chartEmpty'),
  chartPanel: document.querySelector('.signal-panel'),
  systemLight: document.querySelector('#systemLight'),
  systemState: document.querySelector('#systemState'),
  identity: document.querySelector('#identity'),
  updated: document.querySelector('#lastUpdated'),
  search: document.querySelector('#searchInput'),
  export: document.querySelector('#exportButton'),
  migrationButton: document.querySelector('#migrationButton'),
  migrationState: document.querySelector('#migrationState'),
};

elements.range.value = String(state.days);
elements.search.value = state.query;
document.querySelectorAll('[data-site]').forEach((button) => {
  button.classList.toggle('is-active', button.dataset.site === state.site);
});

document.querySelectorAll('[data-site]').forEach((button) => {
  button.addEventListener('click', () => {
    state.site = button.dataset.site;
    document.querySelectorAll('[data-site]').forEach((item) => item.classList.toggle('is-active', item === button));
    syncUrl();
    refreshAll();
  });
});

elements.range.addEventListener('change', () => {
  state.days = Number(elements.range.value);
  syncUrl();
  refreshAll();
});

elements.refresh.addEventListener('click', refreshAll);
elements.search.addEventListener('input', debounce(() => {
  state.query = elements.search.value.trim();
  syncUrl();
  loadPages();
}, 250));
elements.migrationButton.addEventListener('click', migrateLegacy);

refreshAll();

async function refreshAll() {
  setLoading(true);
  clearNotice();
  updateExportLink();
  try {
    await Promise.all([loadSummary(), loadPages()]);
    setSystemState('D1 已连接', 'live');
  } catch (error) {
    showNotice(error.message || '无法读取统计数据。');
    setSystemState('连接异常', 'error');
  } finally {
    setLoading(false);
  }
}

async function loadSummary() {
  const data = await requestJson(`/api/admin/summary?site=${state.site}&days=${state.days}`);
  state.summary = data;
  renderMetrics(data.metrics);
  renderTrend(data.trend);
  renderRanking(data.topPages);
  elements.identity.textContent = `Access identity / ${data.identity?.email || 'unknown'}`;
  elements.updated.textContent = `Last sync / ${formatTime(data.generatedAt)}`;
  document.querySelector('#trendLegend').textContent = `最近 ${data.filter.days} 天`;
}

async function loadPages() {
  const params = new URLSearchParams({ site: state.site, q: state.query, limit: '50' });
  const data = await requestJson(`/api/admin/pages?${params}`);
  renderPageRows(data.pages || []);
}

function renderMetrics(metrics) {
  for (const [name, value] of Object.entries(metrics)) {
    const target = document.querySelector(`[data-metric="${name}"]`);
    if (target) target.textContent = formatNumber(value);
  }
  const yesterday = Number(metrics.yesterday || 0);
  const today = Number(metrics.today || 0);
  const delta = yesterday ? Math.round(((today - yesterday) / yesterday) * 100) : null;
  document.querySelector('#todayDelta').textContent = delta === null
    ? '昨日暂无对比基线'
    : `${delta >= 0 ? '↑' : '↓'} ${Math.abs(delta)}% 相比昨日当前值`;
}

function renderTrend(trend) {
  const svg = document.querySelector('#trendChart');
  const line = document.querySelector('#dataLine');
  const area = document.querySelector('#areaLine');
  const points = document.querySelector('#dataPoints');
  const grid = document.querySelector('#gridLines');
  const width = 960;
  const height = 300;
  const pad = { top: 18, right: 10, bottom: 12, left: 10 };
  const max = Math.max(0, ...trend.map((item) => Number(item.views || 0)));
  const divisor = Math.max(1, trend.length - 1);

  grid.innerHTML = [0, 1, 2, 3].map((index) => {
    const y = pad.top + ((height - pad.top - pad.bottom) / 3) * index;
    return `<line x1="${pad.left}" y1="${y}" x2="${width - pad.right}" y2="${y}" />`;
  }).join('');

  let defs = svg.querySelector('defs');
  if (!defs) {
    defs = document.createElementNS('http://www.w3.org/2000/svg', 'defs');
    defs.innerHTML = '<linearGradient id="areaGradient" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b9c9d8" stop-opacity=".25"/><stop offset="1" stop-color="#b9c9d8" stop-opacity="0"/></linearGradient>';
    svg.prepend(defs);
  }

  if (!trend.length || max === 0) {
    line.setAttribute('d', '');
    area.setAttribute('d', '');
    points.innerHTML = '';
    elements.chartEmpty.hidden = false;
  } else {
    elements.chartEmpty.hidden = true;
    const coordinates = trend.map((item, index) => {
      const x = pad.left + (index / divisor) * (width - pad.left - pad.right);
      const y = height - pad.bottom - (Number(item.views || 0) / max) * (height - pad.top - pad.bottom);
      return { x, y, value: item.views, day: item.day };
    });
    const path = smoothPath(coordinates);
    line.setAttribute('d', path);
    area.setAttribute('d', `${path} L ${coordinates.at(-1).x} ${height - pad.bottom} L ${coordinates[0].x} ${height - pad.bottom} Z`);
    const stride = Math.max(1, Math.ceil(coordinates.length / 12));
    points.innerHTML = coordinates.filter((_, index) => index % stride === 0 || index === coordinates.length - 1).map((point) =>
      `<circle class="data-point" cx="${point.x}" cy="${point.y}" r="3"><title>${escapeHtml(point.day)} · ${formatNumber(point.value)} 次</title></circle>`
    ).join('');
  }

  const first = trend[0];
  const last = trend.at(-1);
  document.querySelector('#axisStart').textContent = first ? formatDay(first.day) : '—';
  document.querySelector('#axisEnd').textContent = last ? formatDay(last.day) : '—';
  document.querySelector('#axisPeak').textContent = `峰值 ${formatNumber(max)}`;
  document.querySelector('#chartDesc').textContent = `最近 ${trend.length} 天，单日峰值 ${max} 次访问。`;
}

function renderRanking(pages) {
  if (!pages.length) {
    elements.ranking.innerHTML = '<li class="ranking-empty">还没有已记录页面。</li>';
    return;
  }
  elements.ranking.innerHTML = pages.map((page, index) => `
    <li class="ranking-item">
      <span class="ranking-index">${String(index + 1).padStart(2, '0')}</span>
      <div class="ranking-copy"><strong>${escapeHtml(page.title || page.path)}</strong><span>${escapeHtml(page.path)}</span></div>
      <span class="ranking-count">${formatNumber(page.views)}</span>
    </li>
  `).join('');
}

function renderPageRows(pages) {
  elements.tableEmpty.hidden = pages.length > 0;
  elements.rows.innerHTML = pages.map((page) => `
    <tr>
      <td class="page-cell"><strong>${escapeHtml(page.title || page.path)}</strong><span>${escapeHtml(page.path)}</span></td>
      <td><span class="site-pill">${page.site === 'home' ? 'WWW' : 'BLOG'}</span></td>
      <td class="numeric">${formatNumber(page.views)}</td>
      <td>${formatDateTime(page.updated_at)}</td>
    </tr>
  `).join('');
}

async function migrateLegacy() {
  const approved = window.confirm('开始把旧 KV 累计数字导入 D1？此操作不会删除或降低已有数据。');
  if (!approved) return;
  elements.migrationButton.disabled = true;
  elements.migrationState.className = 'migration-state is-running';
  let cursor;
  let imported = 0;

  try {
    do {
      const data = await requestJson('/api/admin/migrate-legacy', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ cursor }),
      });
      imported += Number(data.imported || 0);
      cursor = data.done ? null : data.cursor;
      elements.migrationState.querySelector('span').textContent = `已处理 ${imported} 个旧计数…`;
    } while (cursor);

    elements.migrationState.className = 'migration-state is-done';
    elements.migrationState.querySelector('span').textContent = `完成，共导入 ${imported} 个旧计数`;
    await refreshAll();
  } catch (error) {
    elements.migrationState.className = 'migration-state';
    elements.migrationState.querySelector('span').textContent = `导入失败：${error.message}`;
  } finally {
    elements.migrationButton.disabled = false;
  }
}

async function requestJson(url, options) {
  const response = await fetch(url, { ...options, headers: { Accept: 'application/json', ...options?.headers } });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || `请求失败（${response.status}）`);
  return data;
}

function setLoading(active) {
  elements.refresh.classList.toggle('is-loading', active);
  elements.refresh.disabled = active;
  elements.chartPanel.classList.toggle('is-loading', active);
  document.querySelector('#main').setAttribute('aria-busy', String(active));
}

function setSystemState(text, mode) {
  elements.systemState.textContent = text;
  elements.systemLight.className = `system-light is-${mode}`;
}

function showNotice(message) {
  elements.notice.textContent = `${message} 请刷新重试；如果持续出现，请检查 Worker 与 D1 配置。`;
  elements.notice.hidden = false;
}

function clearNotice() {
  elements.notice.hidden = true;
  elements.notice.textContent = '';
}

function updateExportLink() {
  elements.export.href = `/api/admin/export.csv?site=${state.site}`;
}

function syncUrl() {
  const params = new URLSearchParams();
  if (state.site !== 'all') params.set('site', state.site);
  if (state.days !== 30) params.set('days', String(state.days));
  if (state.query) params.set('q', state.query);
  const query = params.toString();
  history.replaceState(null, '', `${window.location.pathname}${query ? `?${query}` : ''}`);
}

function smoothPath(points) {
  if (!points.length) return '';
  if (points.length === 1) return `M ${points[0].x} ${points[0].y}`;
  return points.reduce((path, point, index) => {
    if (index === 0) return `M ${point.x} ${point.y}`;
    const previous = points[index - 1];
    const midpoint = (previous.x + point.x) / 2;
    return `${path} C ${midpoint} ${previous.y}, ${midpoint} ${point.y}, ${point.x} ${point.y}`;
  }, '');
}

function formatNumber(value) {
  return new Intl.NumberFormat('zh-CN').format(Number(value || 0));
}

function formatDay(value) {
  const [, month, day] = value.split('-');
  return `${Number(month)}月${Number(day)}日`;
}

function formatTime(value) {
  return new Intl.DateTimeFormat('zh-CN', { timeZone: 'Asia/Shanghai', hour: '2-digit', minute: '2-digit', second: '2-digit' }).format(new Date(value));
}

function formatDateTime(value) {
  if (!value) return '—';
  const normalized = value.includes('T') ? value : `${value.replace(' ', 'T')}Z`;
  return new Intl.DateTimeFormat('zh-CN', { timeZone: 'Asia/Shanghai', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' }).format(new Date(normalized));
}

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>'"]/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' }[char]));
}

function debounce(fn, wait) {
  let timer;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), wait);
  };
}
