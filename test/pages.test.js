// Renders the pages against the real public/parsed-record.json, as `next build` does.
const test = require('node:test');
const assert = require('node:assert');
const { load, render } = require('./helpers/load');

const history = load('pages/history.tsx'); // before the paginator: the two import each other
const Paginator = load('src/components/paginator.tsx').default;
const Thumbnail = load('src/components/thumbnail.tsx').default;
const Home = load('pages/index.tsx').default;
const data = load('public/parsed-record.json');
const en = load('src/locales/en.json');
const zh = load('src/locales/zh.json');

const count = (html, re) => (html.match(re) || []).length;

test.beforeEach((t) => {
  // Thumbnail asks YouTube for titles while rendering; keep the suite offline.
  t.mock.method(globalThis, 'fetch', async () => ({ json: async () => ({}) }));
});

test('the published record has the shape the pages read', () => {
  assert.ok(data.length > 0);
  assert.equal(new Set(data.map((d) => d.id)).size, data.length, 'ids are React keys and must be unique');
  for (const d of data) {
    assert.ok(typeof d.message === 'string' && d.message, `empty message ${d.id}`);
    assert.equal(typeof d.isDj, 'boolean');
    assert.ok(!Number.isNaN(Date.parse(d.datetime)), `bad date ${d.id}`);
  }
});

test('home greets in the language of the URL', () => {
  assert.ok(render(Home, { locale: 'en' }).includes(en.welcome));
  const html = render(Home, { asPath: '/zh', locale: 'zh' });
  assert.ok(html.includes(zh.welcome));
  assert.ok(html.includes(en.introHK), 'a key missing in zh falls back to en');
});

test('history shows the first six link posts by default', () => {
  const html = render(history.default, { asPath: '/history' });
  const firstLinks = data.filter((d) => d.message.match(history.urlRegex)).slice(0, 6);
  const ids = firstLinks.map((d) => /youtu\.be\/([\w-]{11})/.exec(d.message)?.[1]).filter(Boolean);
  assert.ok(ids.length > 0);
  for (const id of ids) assert.ok(html.includes(`img.youtube.com/vi/${id}/0.jpg`), id);
  assert.ok(!html.includes('dear all, i will share'), 'text posts are hidden');
});

test('history query switches show text posts and audience posts', () => {
  const djText = render(history.default, { asPath: '/history?hideDj=0' });
  assert.ok(djText.includes('dear all, i will share'));
  assert.ok(!djText.includes('appreciated'));
  const everyone = render(history.default, { asPath: '/history?hideDj=0&hideFb=0' });
  assert.ok(everyone.includes('appreciated'));
});

test('thumbnail reads the video id from each YouTube link form', () => {
  for (const link of [
    'https://youtu.be/NZ3wiQ9lblc',
    'https://www.youtube.com/watch?v=NZ3wiQ9lblc&t=10',
    'listen to this https://youtu.be/NZ3wiQ9lblc?t=3',
  ]) {
    const html = render(Thumbnail, { props: { link } });
    assert.ok(html.includes('img.youtube.com/vi/NZ3wiQ9lblc/0.jpg'), link);
    assert.ok(html.includes('href="https://www.youtube.com/watch?v=NZ3wiQ9lblc'), link);
  }
  assert.equal(count(render(Thumbnail, { props: { link: 'https://example.com/a' } }), /<img/g), 0);
});

test('a shorts link gets a thumbnail', { todo: 'BUG: the id is cut from "https://you", so the image is broken' }, () => {
  const html = render(Thumbnail, { props: { link: 'https://youtube.com/shorts/n6mfP0ma-gs?feature=share' } });
  assert.ok(html.includes('img.youtube.com/vi/n6mfP0ma-gs/0.jpg'));
});

const paginator = (asPath, props) => {
  const html = render(Paginator, { asPath, props });
  const input = /<input[^>]*max="(\d+)"[^>]*>/.exec(html)[0];
  return { page: /value="([^"]*)"/.exec(input)[1], pages: Number(/max="(\d+)"/.exec(input)[1]) };
};

test('page count follows the filter and the page size', () => {
  const links = data.filter((d) => d.message.match(history.urlRegex)).length;
  const dj = data.filter((d) => d.isDj).length;
  assert.equal(paginator('/history', { hideText: true, hideFeedback: true }).pages, Math.ceil(links / 6));
  assert.equal(paginator('/history', { hideText: false, hideFeedback: true }).pages, Math.ceil(dj / 6));
  assert.equal(paginator('/history?size=10', { hideText: false, hideFeedback: false }).pages, Math.ceil(data.length / 10));
});

test('a shared link opens on the shared page', () => {
  assert.equal(paginator('/history', { hideText: true }).page, '1');
  assert.equal(paginator('/history?page=3&size=6', { hideText: true }).page, '3');
});

test('a shared link to page 1 opens page 1', { todo: 'BUG: page=1 is never turned into index 0' }, () => {
  assert.equal(paginator('/history?page=1&size=6', { hideText: true }).page, '1');
});
