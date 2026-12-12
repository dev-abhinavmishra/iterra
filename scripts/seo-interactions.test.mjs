import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';

const script = readFileSync(new URL('../shell/public/iterra-pages.js', import.meta.url), 'utf8');
function page(html) {
  const dom = new JSDOM(html, { url: 'https://iterra.test/guides', runScripts: 'outside-only' });
  dom.window.matchMedia = query => ({ matches: query.includes('max-width'), addEventListener() {}, removeEventListener() {} });
  dom.window.eval(script);
  return dom;
}

test('guide lists can expand and collapse repeatedly', () => {
  const dom = page('<ul><li>One</li><li hidden>Two</li><li hidden>Three</li></ul><button class="rows-more">Show all 3 guides</button>');
  const button = dom.window.document.querySelector('button.rows-more');
  const items = [...dom.window.document.querySelectorAll('li')];
  for (let i = 0; i < 2; i++) {
    button.click();
    assert.equal(button.getAttribute('aria-expanded'), 'true');
    assert.deepEqual(items.map(item => item.hidden), [false, false, false]);
    button.click();
    assert.equal(button.getAttribute('aria-expanded'), 'false');
    assert.deepEqual(items.map(item => item.hidden), [false, true, true]);
  }
  dom.window.close();
});

test('search shortcut opens the resource directory on mobile', () => {
  const dom = page('<button data-nav-toggle aria-expanded="false">Browse</button><aside class="side"><input id="navfilter"></aside><main class="content"></main>');
  dom.window.document.dispatchEvent(new dom.window.KeyboardEvent('keydown', { key: 'k', ctrlKey: true, bubbles: true }));
  assert.equal(dom.window.document.body.classList.contains('nav-open'), true);
  assert.equal(dom.window.document.activeElement.id, 'navfilter');
  dom.window.close();
});

test('the horizontal-scroll hint reflects actual table overflow', () => {
  const dom = new JSDOM('<p data-table-hint hidden>Scroll horizontally</p><div class="table-wrap"><table></table></div>', { url: 'https://iterra.test/tools', runScripts: 'outside-only' });
  dom.window.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} });
  const region = dom.window.document.querySelector('.table-wrap');
  let width = 600;
  Object.defineProperty(region, 'scrollWidth', { get: () => width });
  Object.defineProperty(region, 'clientWidth', { get: () => 320 });
  dom.window.eval(script);
  const hint = dom.window.document.querySelector('[data-table-hint]');
  assert.equal(hint.hidden, false);
  width = 320;
  dom.window.dispatchEvent(new dom.window.Event('resize'));
  assert.equal(hint.hidden, true);
  dom.window.close();
});

test('collection search reveals collapsed guides and restores the previous list on clear', () => {
  const dom = page(`<div class="pt-guides"><main><section class="block">
    <h3 class="topic">Planning</h3><ul class="rows"><li>Deadlines</li><li hidden>Semester map</li></ul>
    <button class="rows-more" data-more>Show all</button>
    <h3 class="topic">Memory</h3><ul class="rows"><li>Recall</li></ul>
  </section></main></div>`);
  const doc = dom.window.document;
  const search = doc.querySelector('.collection-search input');
  function filter(value) {
    search.value = value;
    search.dispatchEvent(new dom.window.Event('input'));
  }
  filter('semester');
  assert.equal(doc.querySelector('[role=status]').textContent, '1 result');
  assert.equal(doc.querySelector('li:nth-child(2)').hidden, false);
  assert.equal(doc.querySelector('.rows-more').hidden, true);
  assert.equal(doc.querySelectorAll('h3')[1].hidden, true);
  filter('missing');
  assert.match(doc.querySelector('[role=status]').textContent, /No matches/);
  filter('');
  assert.equal(doc.querySelector('li:nth-child(2)').hidden, true);
  assert.equal(doc.querySelector('.rows-more').hidden, false);
  assert.equal(doc.querySelectorAll('h3')[1].hidden, false);
  dom.window.close();
});
