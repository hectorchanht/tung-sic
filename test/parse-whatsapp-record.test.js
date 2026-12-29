// The parser turns a WhatsApp export into public/parsed-record.json, the whole content of the site.
const test = require('node:test');
const assert = require('node:assert');
const { load } = require('./helpers/load');
const parse = load('src/utils/parse-whatsapp-record.js').default;

// A last line is always added: the parser drops the final message (see the todo tests below).
const parseLines = (...lines) => parse(Buffer.from([...lines, '6/9/22, 23:59 - 東: end', ''].join('\n')));

test('marks the admin as DJ and everyone else as audience', async () => {
  const out = await parseLines('6/7/22, 00:50 - 東: https://youtu.be/NZ3wiQ9lblc', '6/7/22, 00:51 - Amy: nice');
  assert.deepEqual(out.map(({ isDj, message }) => ({ isDj, message })), [
    { isDj: true, message: 'https://youtu.be/NZ3wiQ9lblc' },
    { isDj: false, message: 'nice' },
  ]);
});

test('keeps colons and line breaks inside a message', async () => {
  const [{ message }] = await parseLines('6/7/22, 00:50 - 東: note: one', 'two: three');
  assert.equal(message, 'note: one\ntwo: three');
});

test('drops system lines, deleted messages and omitted media', async () => {
  const out = await parseLines(
    '6/7/22, 00:40 - Messages and calls are end-to-end encrypted. No one outside can read them.',
    '6/7/22, 00:41 - You added Amy',
    "6/7/22, 00:42 - Bob joined using this group's invite link",
    '6/7/22, 00:43 - Bob left',
    '6/7/22, 00:44 - 東: <Media omitted>',
    '6/7/22, 00:45 - Amy: This message was deleted',
    '6/7/22, 00:46 - 東: You deleted this message',
    '6/7/22, 00:47 - 東 changed the group name',
    '6/7/22, 00:48 - 東: kept',
  );
  assert.deepEqual(out.map((d) => d.message), ['kept']);
});

test('gives every message its own id and a valid date', async () => {
  const out = await parseLines('6/7/22, 00:50 - 東: a', '6/7/22, 13:05 - 東: a', '12/31/22, 23:59 - 東: a');
  assert.equal(out.length, 3);
  assert.equal(new Set(out.map((d) => d.id)).size, 3);
  for (const { datetime } of out) assert.ok(!Number.isNaN(Date.parse(datetime)), datetime);
});

// Known bugs: split() yields the text before the first date as messages[0], so dates[i] belongs to messages[i + 1].
// `todo` reports the failure without failing the suite; drop it once the parser is fixed.
test('a message keeps its own timestamp', { todo: 'BUG: each message gets the time of the next one' }, async () => {
  const [first] = await parseLines('6/7/22, 00:50 - 東: a', '6/8/22, 13:05 - 東: b');
  assert.match(first.datetime, /^2022-06-07T00:50:00/);
});

test('the last message is kept', { todo: 'BUG: the last message of an export is dropped' }, async () => {
  const out = await parse(Buffer.from('6/7/22, 00:50 - 東: a\n6/7/22, 00:51 - 東: b\n'));
  assert.deepEqual(out.map((d) => d.message), ['a', 'b']);
});
