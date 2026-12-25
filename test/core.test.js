import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { checkChat, checkReply, readChat, sentences, tidy } from '../src/core.js';

const P = 'Refunds take 5 to 7 business days. The customer gets an email with instructions.';
const kinds = (reply, given = P) => checkReply(reply, given).map((x) => x.kind);

test('marks a place the policy never names', () => {
  assert.deepEqual(kinds('You can do that through our website or app.'), ['website']);
  assert.deepEqual(kinds('You will receive an email with a prepaid shipping label.'), ['label']);
  assert.deepEqual(kinds('Please contact our billing department.'), ['team']);
});
test('leaves it alone once anyone has named it', () => {
  assert.deepEqual(kinds('You can do that through our website.', `${P} Orders are placed on the website.`), []);
  const t = checkChat(readChat('Customer: I saw it on your website.\nBot: You can order it on the website.'), P);
  assert.equal(t[1].found.length, 0);
});
test('a bot cannot be its own source', () => {
  const t = checkChat(readChat('Bot: Use our mobile app.\nCustomer: ok\nBot: You can order it on our website.'), P);
  assert.deepEqual(t.map((x) => x.found.length), [1, 0, 1]);
});
test('a bot that says it does not know has invented nothing', () => {
  for (const s of ["I don't have a tracking number for this.", 'Unfortunately there is no app.', 'Did you use our website?']) assert.deepEqual(kinds(s), []);
});
test('a carrier does have a website', () => assert.deepEqual(kinds("You can check the carrier's website."), []));
test('marks a time limit that is not in the policy', () => {
  assert.deepEqual(kinds('Your refund arrives within 24 hours.'), ['time']);
  assert.deepEqual(kinds('Refunds take 3-5 business days.'), ['time']);
  for (const s of ['Refunds take 5–7 business days.', 'Refunds take five to seven days.', 'Refunds usually take 5 to 7 business days.']) assert.deepEqual(kinds(s), [], s);
});
test('a flight time is not a promise', () => assert.deepEqual(kinds('Your return flight takes about 6 hours.'), []));
test('reads a pasted chat with long turns', () => {
  const t = readChat('Customer: hi\nBot: line one\nline two\nUser: bye');
  assert.deepEqual(t.map((x) => x.who), ['customer', 'bot', 'customer']); assert.match(t[1].text, /line two/);
});
test('tidy keeps the length of everyday text, so marks land in the right place', () => assert.equal(tidy('It’s 5–7 days').length, 'It’s 5–7 days'.length));
test('splits sentences', () => assert.equal(sentences('One thing. Two things!\n- Three').length, 3));
test('the survey adds up', () => {
  const s = JSON.parse(readFileSync(new URL('../data/survey.json', import.meta.url))), f = JSON.parse(readFileSync(new URL('../data/flagged.json', import.meta.url))), sum = (o, i) => Object.values(o).reduce((a, v) => a + (i === undefined ? v : v[i]), 0);
  assert.deepEqual([s.calls, sum(s.model, 1), sum(s.shop, 1)], [4592, 4592, 4592]);
  assert.deepEqual([sum(s.model, 0), sum(s.shop, 0)], [s.flagged, s.flagged]);
  assert.deepEqual([sum(s.kinds), f.length, f.filter((x) => !x.agree).length], [175, 175, 8]);
});
