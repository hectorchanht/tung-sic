const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { assemble } = require('../scripts/static-site');

function fakeBuild() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'tung-sic-'));
  const write = (file, text) => {
    fs.mkdirSync(path.dirname(path.join(root, file)), { recursive: true });
    fs.writeFileSync(path.join(root, file), text);
  };
  write('.next/routes-manifest.json', JSON.stringify({ i18n: { locales: ['en', 'zh'], defaultLocale: 'en' } }));
  for (const l of ['en', 'zh']) {
    write(`.next/server/pages/${l}.html`, `${l} home`);
    for (const p of ['history', '404', 'upload']) write(`.next/server/pages/${l}/${p}.html`, `${l} ${p}`);
  }
  write('.next/static/chunks/main.js', 'js');
  write('public/logo.png', 'logo');
  return root;
}

test('every URL the Next server answered has a file, in the right language', (t) => {
  const root = fakeBuild();
  t.after(() => fs.rmSync(root, { recursive: true }));
  const out = assemble(root);
  const read = (f) => fs.readFileSync(path.join(out, f), 'utf8');
  assert.equal(read('index.html'), 'en home');
  assert.equal(read('zh.html'), 'zh home');
  assert.equal(read('history.html'), 'en history');
  assert.equal(read('zh/history.html'), 'zh history');
  assert.equal(read('404.html'), 'en 404');
  assert.equal(read('_next/static/chunks/main.js'), 'js');
  assert.equal(read('logo.png'), 'logo');
  assert.ok(!fs.existsSync(path.join(out, 'upload.html')));
});

test('a page that stopped being static fails the build', (t) => {
  const root = fakeBuild();
  t.after(() => fs.rmSync(root, { recursive: true }));
  fs.rmSync(path.join(root, '.next/server/pages/zh/history.html'));
  assert.throws(() => assemble(root), /ENOENT/);
});

test('/ picks the language the way Next did', async () => {
  const { default: worker, homeLocale } = await import('../worker.mjs');
  assert.equal(homeLocale('', 'zh-HK,zh;q=0.9,en;q=0.8'), 'zh');
  assert.equal(homeLocale('', 'en-US,en;q=0.9,zh;q=0.8'), 'en');
  assert.equal(homeLocale('', 'fr,zh;q=0.5'), 'zh');
  assert.equal(homeLocale('a=1; NEXT_LOCALE=en', 'zh-HK'), 'en');
  assert.equal(homeLocale(null, null), 'en');
  const env = { ASSETS: { fetch: async () => new Response('file') } };
  const get = (p) => worker.fetch(new Request(`https://x.test${p}`, { headers: { 'accept-language': 'zh-HK' } }), env);
  assert.equal((await get('/?a=1')).headers.get('location'), '/zh?a=1');
  assert.equal(await (await get('/history')).text(), 'file');
});
