import test from 'node:test';
import assert from 'node:assert/strict';
import { resolveSeoRequest } from './seo-pages.mjs';
import { readFileSync } from 'node:fs';

test('resource indexes, articles, and their assets resolve without SPA fallback', () => {
  for (const [path, heading] of [
    ['/guides', 'How to <em>study</em>'], ['/topics', 'topic'], ['/tools', 'tools'],
    ['/compare', 'Compar'], ['/alternatives', 'Alternative'],
    ['/guides/plan-a-semester', 'plan a semester'], ['/tools/boxed', 'Boxed'],
    ['/compare/iterra-vs-notion', 'Notion'], ['/topics/study-skills', 'Study Skills'],
  ]) {
    const response = resolveSeoRequest(path);
    assert.equal(response?.status, 200, path);
    assert.match(response.body.toLowerCase(), new RegExp(heading.toLowerCase()), path);
    const css = response.body.match(/href="\/(iterra-assets\/pages\.[a-f0-9]+\.css)"/);
    assert.ok(css, path);
    assert.match(resolveSeoRequest('/' + css[1]).type, /^text\/css/);
    const js = response.body.match(/src="\/(iterra-assets\/pages\.[a-f0-9]+\.js)"/);
    assert.ok(js, path);
    assert.match(resolveSeoRequest('/' + js[1]).type, /^text\/javascript/);
  }
  assert.equal(resolveSeoRequest('/guides/no-such-guide').status, 404);
  assert.equal(resolveSeoRequest('/marketing'), null);
});

test('deployment rewrite leaves resource indexes and pages to static hosting', () => {
  const { rewrites } = JSON.parse(readFileSync(new URL('../vercel.json', import.meta.url), 'utf8'));
  const pattern = new RegExp('^' + rewrites[0].source + '$');
  for (const route of ['/guides', '/guides/plan-a-semester', '/tools', '/topics', '/compare', '/alternatives']) {
    assert.equal(pattern.test(route), false, route);
  }
  assert.equal(pattern.test('/marketing'), true);
});
import { GUIDES } from './seo-guides-data.mjs';
import { COMPARE_PAGES } from './seo-compare-data.mjs';
import { TOOLS, TOPIC_PAGES } from './seo-pages.mjs';

test('every resource page uses the shared marketing navigation and generated stylesheet', () => {
  const paths = [
    ...GUIDES.map(g => `/guides/${g.slug}`),
    ...TOOLS.map(t => t.path),
    ...TOPIC_PAGES.map(t => `/topics/${t.slug}`),
    ...COMPARE_PAGES.map(p => `/${p.section}/${p.slug}`),
  ];
  for (const path of paths) {
    const result = resolveSeoRequest(path);
    assert.equal(result?.status, 200, path);
    assert.ok(result.body.includes('aria-label="Marketing navigation"'), path);
    assert.ok(result.body.includes('href="/marketing"'), path);
    assert.ok(result.body.includes('<h1'), path);
  }
});

test('comparison tables expose their first column heading', () => {
  for (const path of ['/compare/iterra-vs-notion', '/alternatives/best-study-apps']) {
    const html = resolveSeoRequest(path).body;
    assert.match(html, /<thead><tr><th scope="col">(?:Quality|Rank)<\/th>/, path);
    assert.match(html, /class="table-hint" data-table-hint hidden/, path);
  }
});

test('guide contents, FAQ and related links match the published articles', () => {
  const slugs = new Set(GUIDES.map(g => g.slug));
  assert.equal(slugs.size, GUIDES.length);
  for (const guide of GUIDES) {
    const html = resolveSeoRequest('/guides/' + guide.slug).body;
    const anchors = [...html.matchAll(/<a class="h-anchor" href="#([^"]+)"/g)].map(m => m[1]);
    assert.equal(anchors.length, guide.sections.length, guide.slug);
    assert.equal(new Set(anchors).size, anchors.length, guide.slug);
    for (const id of anchors) assert.ok(html.includes('<h2 id="' + id + '">'), guide.slug);
    assert.equal((html.match(/<details class="faq"/g) || []).length, guide.faq.length, guide.slug);
    for (const related of guide.related) {
      assert.ok(slugs.has(related), related);
      assert.ok(html.includes('href="/guides/' + related + '"'), guide.slug);
    }
  }
});
