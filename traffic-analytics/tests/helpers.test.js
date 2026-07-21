import test from 'node:test';
import assert from 'node:assert/strict';
import { canonicalPath, dateKey, legacyKeyToPage } from '../src/index.js';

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
