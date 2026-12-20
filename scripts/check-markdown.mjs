import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(path, 'utf8');
const sitemap = [...read('dist/sitemap-0.xml').matchAll(/<loc>([^<]+)<\/loc>/g)];
const links = [...read('dist/llms.txt').matchAll(/^- \[.+\]\((https:\/\/\S+\.md)\)$/gm)]
  .map((match) => match[1]);
const indexed = new Set(links);
assert.ok(sitemap.length > 0);
assert.equal(indexed.size, links.length, 'Duplicate links in llms.txt');
assert.equal(indexed.size, sitemap.length, 'Index and sitemap coverage differ');

for (const [, page] of sitemap) {
  const url = new URL(page);
  const markdown = new URL(url.pathname === '/' ? '/index.md' : url.pathname.slice(0, -1) + '.md', url);
  assert.ok(indexed.has(markdown.href), `Missing from llms.txt: ${page}`);
  const html = read(`dist${decodeURIComponent(url.pathname)}index.html`);
  assert.ok(html.includes(`rel="alternate" type="text/markdown" href="${markdown.href}"`), page);
  assert.ok(html.includes('rel="index" type="text/plain" href="/llms.txt"'), page);
  const text = read(`dist${decodeURIComponent(markdown.pathname)}`);
  assert.ok(text.startsWith('# ') && text.includes(`[网页原文](${page})`), markdown.href);
}

const source = read('src/content/docs/3lh/03-10/08/index.md').replace(/^---\r?\n[\s\S]*?\n---\r?\n/, '');
assert.ok(read('dist/3lh/03-10/08.md').endsWith(source.trimEnd() + '\n'), 'Article body changed');
assert.ok(read('dist/3lh/03-10.md').includes('/3lh/03-10/08.md)'));
assert.ok(!read('dist/404.html').includes('type="text/markdown"'));
console.log(`Verified ${indexed.size} Markdown pages and their HTML and llms.txt links.`);
