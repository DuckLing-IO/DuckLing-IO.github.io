import { createRequire } from 'node:module';
import path from 'node:path';

const require = createRequire(import.meta.url);
let playwright;
try {
  playwright = require('playwright');
} catch {
  const modulesRoot = process.env.CODEX_NODE_MODULES;
  if (!modulesRoot) throw new Error('Playwright is not installed');
  playwright = require(path.join(modulesRoot, 'playwright'));
}
const { chromium } = playwright;

const baseUrl = process.env.QA_BASE_URL || 'http://127.0.0.1:8787/admin/';
const outputDir = process.env.QA_OUTPUT_DIR || path.resolve('../output/playwright');
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const errors = [];

async function inspect(viewport, filename) {
  const page = await browser.newPage({ viewportSize: viewport, deviceScaleFactor: 1 });
  page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()); });
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto(baseUrl, { waitUntil: 'networkidle', timeout: 12_000 });
  await page.locator('[data-site="blog"]').click();
  await page.locator('#rangeSelect').selectOption('7');
  await page.waitForLoadState('networkidle', { timeout: 8_000 });
  await page.keyboard.press('Tab');
  await page.screenshot({ path: path.join(outputDir, filename), fullPage: true });

  const layout = await page.evaluate(() => ({
    title: document.title,
    heading: document.querySelector('h1')?.textContent?.trim(),
    tableRows: document.querySelectorAll('#pageRows tr').length,
    overflow: document.documentElement.scrollWidth > document.documentElement.clientWidth,
    activeSite: document.querySelector('[data-site].is-active')?.dataset.site,
    range: document.querySelector('#rangeSelect')?.value,
  }));
  await page.close();
  return layout;
}

const desktop = await inspect({ width: 1440, height: 1000 }, 'traffic-admin-desktop.png');
const mobile = await inspect({ width: 390, height: 844 }, 'traffic-admin-mobile.png');
await browser.close();

console.log(JSON.stringify({ desktop, mobile, errors }, null, 2));
if (desktop.overflow || mobile.overflow || errors.length) process.exitCode = 1;
