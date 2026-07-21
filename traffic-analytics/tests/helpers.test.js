import test from 'node:test';
import assert from 'node:assert/strict';
import {
  canonicalPath,
  classifyBrowser,
  classifyDevice,
  classifyOperatingSystem,
  dateKey,
  legacyKeyToPage,
  normalizeCountry,
  normalizeIpAddress,
  normalizeReferrerDomain,
} from '../src/index.js';

test('canonicalPath normalizes encoded paths and removes query strings', () => {
  assert.equal(canonicalPath('/post/MySQL-%E7%B4%A2%E5%BC%95.html?from=home'), '/post/MySQL-索引.html');
  assert.equal(canonicalPath('/post/测试文章.html'), '/post/测试文章.html');
  assert.equal(canonicalPath('post/a.html/'), '/post/a.html');
  assert.equal(canonicalPath('/'), '/');
});

test('legacy homepage key maps to the home site', () => {
  assert.deepEqual(legacyKeyToPage('site-views'), {
    site: 'home',
    path: '/',
    title: 'DuckLing 首页',
  });
});

test('legacy article key keeps readable Chinese title', () => {
  assert.deepEqual(legacyKeyToPage('MySQL-%E7%B4%A2%E5%BC%95'), {
    site: 'blog',
    path: '/post/MySQL-索引.html',
    title: 'MySQL-索引',
  });
});

test('dateKey respects the configured timezone', () => {
  assert.equal(dateKey(new Date('2026-07-20T16:30:00Z'), 'Asia/Shanghai'), '2026-07-21');
});

test('visitor metadata helpers normalize trusted request values', () => {
  assert.equal(normalizeIpAddress(' 203.0.113.42 '), '203.0.113.42');
  assert.equal(normalizeIpAddress('2001:db8::8a2e:370:7334'), '2001:db8::8a2e:370:7334');
  assert.equal(normalizeIpAddress('not-an-ip'), '');
  assert.equal(normalizeCountry('cn'), 'CN');
  assert.equal(normalizeCountry('unknown'), 'XX');
  assert.equal(normalizeReferrerDomain('https://blog.duckee.top/post/a.html'), 'internal');
  assert.equal(normalizeReferrerDomain('https://github.com/DuckLing-IO'), 'github.com');
});

test('user agent helpers classify common mobile traffic', () => {
  const ua = 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 Chrome/125.0 Mobile Safari/537.36';
  assert.equal(classifyDevice(ua), 'mobile');
  assert.equal(classifyBrowser(ua), 'Chrome');
  assert.equal(classifyOperatingSystem(ua), 'Android');
});
