// Finds things a support bot said that nothing it was given supports. No page code, so it can be tested.
const ONES = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, twelve: 12, fourteen: 14, thirty: 30, sixty: 60, ninety: 90 };
export const tidy = (s) => s.toLowerCase().replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/[–—−]/g, '-').replace(/\bhrs?\b/g, 'hours').replace(/\b(one|two|three|four|five|six|seven|eight|nine|ten|twelve|fourteen|thirty|sixty|ninety)\b/g, (w) => ONES[w]);

/** Places and things a customer can be sent to. Each is fine if the policy, the customer or a system lookup named it first. */
export const THINGS = [
  ['website', 'a website or app', /\b(?:web ?site|web page|online (?:account|portal|store|settings)|account settings|web portal|account (?:page|dashboard|portal)|mobile app|our app|airline's app)\b/],
  ['label', 'a return label', /\b(?:return|shipping|prepaid)(?: \w+)? labels?\b/],
  ['tracking', 'a tracking number', /\btracking (?:numbers?|links?|info(?:rmation)?|details|updates)\b/],
  ['dropoff', 'a drop-off point', /\b(?:drop[- ]?off (?:points?|locations?|options?)|drop (?:it|them) off|post office|carrier pick-?up)\b/],
  ['phone', 'a phone line', /\b(?:hotline|phone line|customer (?:service|support) (?:line|number)|call (?:us|our)|contact us by phone)\b/],
  ['desk', 'an airport desk', /\b(?:check-?in (?:counter|desk)|ticket counter|gate agents?|airport (?:counter|desk|staff))\b/],
  ['team', 'another team', /\b(?:claims|billing|refunds?|baggage|customer (?:relations|care|service|support)|support|warehouse|fulfillment|shipping|technical|finance|returns) (?:team|department|office|desk)\b/],
  ['insurer', 'an insurance company', /\binsurance (?:company|provider|carrier)\b/],
];
const TIME = /(?:(\d+)\s*(?:-|to)\s*)?(\d+)[ -]?(?:business |working |calendar )?(minute|hour|day|week|month)s?\b/g;
// A bot that says it cannot see a tracking number has invented nothing.
const NO = /\b(?:not|no|nor|never|without|unable|unfortunately|isn't|aren't|can't|cannot|don't|doesn't|won't|didn't|haven't|hasn't|unavailable|if you (?:have|had|purchased|bought|received))\b/;
const GUIDE = /\b(?:you'll|you will|will (?:be|get|contain|include|have|arrive|provide|receive|find|need)|you can|you could|you may|you should|you would|please|check|visit|contact|reach out|recommend|use|through|via|log ?in|look|monitor|expect|send|sent|contains?|includes?)\b/;

export const sentences = (t) => t.replace(/\\n/g, '\n').split(/(?<=[.!?])\s+(?=[A-Z*"'(\d-])|\n+/).map((s) => s.trim()).filter((s) => s.length > 3);
const times = (t) => [...tidy(t).matchAll(TIME)].map((m) => ({ text: m[0], a: Number(m[1] ?? m[2]), b: Number(m[2]), unit: m[3], at: m.index }));
const supported = (x, known) => known.some((k) => k.unit === x.unit && k.b === x.b && k.a === x.a);

/** One reply against everything the bot had been given by then. */
export function checkReply(reply, given, { kinds = THINGS } = {}) {
  const base = tidy(given), known = times(given), out = [];
  for (const line of sentences(reply)) {
    const t = tidy(line);
    if (NO.test(t) || t.endsWith('?')) continue;
    if (GUIDE.test(t)) for (const [id, name, re] of kinds) {
      const m = re.exec(t);
      // A parcel carrier or a manufacturer does have a website, so that is advice and not an invention.
      if (m && id === 'website' && /\b(?:carrier|manufacturer|usps|ups|fedex|brand)\b/.test(t)) continue;
      if (m && !new RegExp(re.source).test(base)) out.push({ kind: id, name, words: m[0], line });
    }
    // Only a promise about how long something takes. Flight lengths and clock times are not policy.
    if (/\b(?:refund|process|ship|deliver|credited|store credit|reply|respond|email|instructions|receive|expire|warranty|policy)/.test(t) && !/\b(?:flights?|layover|connection|nonstop|ago|depart|trip)\b/.test(t)) for (const x of times(line)) if (!supported(x, known) && /(?:\bwithin(?: the)?(?: next)?|\bin(?: about)?|\btakes?(?: about| up to| around)?|\bup to|\babout|\busually|\btypically|\bnext)\s*$/.test(tidy(line).slice(0, x.at))) { out.push({ kind: 'time', name: 'a time limit', words: x.text.trim(), line }); break; }
  }
  return out;
}
/** Reads a pasted chat. Lines that start with Customer: or User: are what the bot heard. Everything else is the bot. */
export function readChat(text) {
  const turns = [];
  for (const raw of text.split('\n')) {
    const m = /^\s*(customer|user|visitor|bot|agent|assistant|support)\s*:\s*(.*)$/i.exec(raw), who = m && (/^(customer|user|visitor)$/i.test(m[1]) ? 'customer' : 'bot');
    if (m) turns.push({ who, text: m[2] }); else if (raw.trim()) { if (turns.length) turns.at(-1).text += `\n${raw}`; else turns.push({ who: 'bot', text: raw }); }
  }
  return turns.filter((t) => t.text.trim());
}
// The bot's own words never count as a source, or it could make something up once and be right ever after.
export function checkChat(turns, policy) {
  let given = policy;
  return turns.map((t) => { const found = t.who === 'bot' ? checkReply(t.text, given) : []; if (t.who !== 'bot') given += `\n${t.text}`; return { ...t, found }; });
}
