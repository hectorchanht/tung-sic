// /api/file refreshes the site's data under `yarn dev`. It writes to ./public of the working directory,
// so this file runs inside a temp folder and never touches the repo's own data.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const http = require('http');
const os = require('os');
const path = require('path');
const { load } = require('./helpers/load');
const { default: handler, config } = load('pages/api/file.js');

let base;
let dir;
let server;
const home = process.cwd();

test.before(async () => {
  dir = fs.mkdtempSync(path.join(os.tmpdir(), 'tung-sic-upload-'));
  fs.mkdirSync(path.join(dir, 'public'));
  process.chdir(dir);
  server = http.createServer((req, res) => {
    res.status = (code) => { res.statusCode = code; return res; }; // the two Next helpers the handler uses
    res.send = (body) => res.end(body);
    handler(req, res);
  });
  await new Promise((done) => server.listen(0, '127.0.0.1', done));
  base = `http://127.0.0.1:${server.address().port}`;
});

test.after(() => {
  server.close();
  process.chdir(home);
  fs.rmSync(dir, { recursive: true, force: true });
});

const upload = (text, type, name) => {
  const body = new FormData();
  body.append('file', new Blob([text], { type }), name);
  return fetch(base, { method: 'POST', body });
};

test('Next must leave the body alone so formidable can read it', () => {
  assert.equal(config.api.bodyParser, false);
});

test('a WhatsApp export becomes parsed-record.json', async () => {
  const res = await upload('6/7/22, 00:50 - 東: hello\n6/7/22, 00:51 - 東: end\n', 'text/plain', 'chat.txt');
  assert.equal(res.status, 201);
  const saved = JSON.parse(fs.readFileSync(path.join(dir, 'public/parsed-record.json'), 'utf8'));
  assert.equal(saved[0].message, 'hello');
  assert.equal(saved[0].isDj, true);
  assert.ok(!fs.existsSync(path.join(dir, 'public/chat.txt')), 'the raw chat must not be published');
});

test('any other file is stored under its own name, unchanged', async () => {
  const res = await upload('{"a":1}', 'application/json', 'extra.json');
  assert.equal(res.status, 201);
  assert.equal(fs.readFileSync(path.join(dir, 'public/extra.json'), 'utf8'), '{"a":1}');
});

test('an unknown method gets 404', async () => {
  assert.equal((await fetch(base, { method: 'PATCH' })).status, 404);
});
