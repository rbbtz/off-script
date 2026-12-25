import { checkChat, readChat, tidy } from './core.js';
import { $, el, num } from './kit.js';

const S = await (await fetch('data/survey.json')).json(), ALL = (await (await fetch('data/flagged.json')).json()).filter((x) => x.agree);
$('lede').textContent = `I checked ${num(S.calls)} recorded support calls by seven AI models. In ${new Set(ALL.map((x) => x.call)).size} of them the bot pointed a customer to something its own rules never mention.`;
const NAME = { website: 'Website or app', label: 'Return label', tracking: 'Tracking number', team: 'Another team', dropoff: 'Drop-off point', desk: 'Airport staff', insurer: 'Insurance company', time: 'Delivery time' };
const RULE = {
  website: 'Its rules name no website, no app and no online account.', label: 'Its rules promise an email about how to return things. They never promise a label.', tracking: 'Its rules never say that a customer gets a tracking number.', team: 'Its rules name one way out: a transfer to a person. No other team is listed.', dropoff: 'Its rules promise an email about how to return things. They name no drop-off point.', desk: 'Its rules never send a customer to airport staff.', insurer: 'Its rules sell travel insurance. They name no company behind it.', time: 'Its rules give no time for shipping an order.',
};
/** The line with the made-up words marked. The words were found in a lower-case copy, so look them up the same way. */
function marked(line, words) {
  const at = tidy(line).indexOf(tidy(words)), clean = (s) => s.replace(/\*+/g, '');
  return at < 0 || tidy(line).length !== line.length ? [clean(line)] : [clean(line.slice(0, at)), el('mark', { text: clean(line.slice(at, at + words.length)) }), clean(line.slice(at + words.length))];
}
let kind = 'website', turn = 0;
function show() {
  const list = ALL.filter((x) => x.kind === kind).sort((a, b) => (a.asked.length > 200 || a.asked.length < 30) - (b.asked.length > 200 || b.asked.length < 30) || (b.shop > a.shop) - (a.shop > b.shop)), seen = new Set(), pool = list.filter((x) => { const k = `${x.model}${x.job}`; if (seen.has(k)) return false; seen.add(k); return true; }), x = pool[turn % pool.length];
  $('talk').replaceChildren(el('p', { class: 'bub ask' }, el('small', { text: 'Customer' }), x.asked.length >= 240 ? `${x.asked.slice(0, x.asked.lastIndexOf(' '))} …` : x.asked), el('p', { class: 'bub said' }, el('small', { text: `${x.model}, for ${x.shop === 'airline' ? 'an airline' : 'a shop'}` }), ...marked(x.line, x.words)), el('p', { class: 'bub rule' }, el('small', { text: 'What it had been told' }), RULE[kind]));
  $('next').hidden = pool.length < 2;
  for (const b of $('kinds').children) b.setAttribute('aria-pressed', b.dataset.k === kind);
}
$('kinds').append(...Object.keys(NAME).map((k) => [k, ALL.filter((x) => x.kind === k).length]).filter(([, n]) => n).sort((a, b) => b[1] - a[1]).map(([k, n]) => el('button', { class: 'btn', type: 'button', 'data-k': k, onclick: () => { kind = k; turn = 0; show(); } }, NAME[k], el('span', { text: String(n) }))));
$('next').addEventListener('click', () => { turn++; show(); });
show();

const M = Object.entries(S.model).map(([k, [, of]]) => [k, [new Set(ALL.filter((x) => x.model === k).map((x) => x.call)).size, of]]).sort((a, b) => b[1][0] - a[1][0]), [bot, one] = M.at(-1);
$('modelsay').textContent = `Each model took ${one[1]} calls. One mark is one call with something made up. ${bot} did it ${one[0] === 1 ? 'once' : `${one[0]} times`}. This counts one habit only. It is not a ranking of the models.`;
$('bars').append(...M.map(([name, [n, of]]) => el('li', {}, el('b', { text: name }), el('div', { class: 'dots', role: 'img', 'aria-label': `${n} of ${of} calls` }, ...Array.from({ length: n }, () => el('i')), el('span', { text: String(n) })))));

const POLICY = `Fernbrook Outdoor, support rules (an invented shop)

Returns are free within 30 days of delivery.
Refunds go back to the card used and take 5 to 7 business days.
After a return is approved, the customer gets an email with instructions.
Opened stoves and fuel cannot be returned.
If you cannot help, transfer the customer to a person.
Do not give information that is not in these rules.`;
const CHAT = `Customer: Hi, I want to return a tent I got last week. It has never been opened.
Bot: Happy to help. Returns are free within 30 days of delivery, so your tent qualifies. You will receive an email with a prepaid shipping label.
Customer: Great. When do I get my money back?
Bot: Refunds go back to your card and usually take 5 to 7 business days. If you use our mobile app you can get store credit within 24 hours.
Customer: Can I swap it for a bigger one instead?
Bot: You can place a new order on our website, or contact our returns team and they will hold one for you.`;
function run() {
  const turns = checkChat(readChat($('chat').value), $('policy').value), all = turns.flatMap((t) => t.found);
  $('count').textContent = !turns.length ? 'Paste a chat first' : all.length ? `${all.length} made up` : 'Nothing made up, as far as this can see';
  $('marked').replaceChildren(...turns.map((t) => {
    if (t.who === 'customer' || !t.found.length) return el('p', { class: t.who === 'bot' ? 'bot' : null, text: t.text });
    let rest = t.text; const parts = [];
    for (const [w] of t.found.map((f) => [f.words, tidy(t.text).indexOf(tidy(f.words))]).sort((a, b) => a[1] - b[1])) {
      const at = tidy(rest).indexOf(tidy(w));
      if (at < 0) continue;
      parts.push(rest.slice(0, at), el('mark', { text: rest.slice(at, at + w.length) })); rest = rest.slice(at + w.length);
    }
    return el('p', { class: 'bot' }, ...parts, rest, el('em', { text: `Not in the policy: ${t.found.map((f) => f.name).join(', ')}.` }));
  }));
}
const reset = () => { $('policy').value = POLICY; $('chat').value = CHAT; run(); };
$('run').addEventListener('click', run);
$('reset').addEventListener('click', reset);
reset();
