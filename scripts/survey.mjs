// Runs the checker over recorded AI support chats from tau2-bench (MIT License) and writes data/survey.json.
// node --max-old-space-size=4000 scripts/survey.mjs folder-with-recordings
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { checkReply } from '../src/core.js';
const dir = process.argv[2], NAMES = { 'claude-opus-4-5': 'Claude Opus 4.5', 'claude-sonnet-4-5': 'Claude Sonnet 4.5', geminiflash: 'Gemini 3 Flash', geminipro: 'Gemini 3 Pro', 'glm-5': 'GLM-5', 'gpt-5.2': 'GPT-5.2', 'qwen3.5': 'Qwen 3.5' };
const policy = { airline: readFileSync(`${dir}/airline.md`, 'utf8'), retail: readFileSync(`${dir}/retail.md`, 'utf8') };
const calls = [], hits = [];
for (const f of readdirSync(dir).filter((x) => x.endsWith('.json')).sort()) {
  const shop = f.includes('airline') ? 'airline' : 'retail', model = NAMES[Object.keys(NAMES).find((k) => f.startsWith(k))];
  const { simulations } = JSON.parse(readFileSync(`${dir}/${f}`, 'utf8'));
  for (const s of simulations) {
    let given = policy[shop], last = ''; const found = [];
    for (const m of s.messages) {
      let text = m.content ?? '';
      if (m.role === 'assistant' && text) {
        if (/^\s*\{/.test(text)) { try { text = JSON.parse(text).message ?? text; } catch { /* Not wrapped. */ } }
        for (const x of checkReply(text, given)) if (!found.some((y) => y.kind === x.kind)) found.push({ ...x, asked: last });
      } else if (m.role === 'user') last = text;
      if (m.role !== 'system' && m.role !== 'assistant') given += `\n${text}`;
    }
    calls.push({ model, shop, kinds: found.map((x) => x.kind) });
    for (const x of found) hits.push({ call: calls.length, model, shop, job: s.task_id, ...x });
  }
}
writeFileSync(process.argv[3] ?? '/tmp/hits.json', JSON.stringify(hits, null, 1));
const by = (k) => Object.fromEntries([...new Set(calls.map((c) => c[k]))].map((v) => { const l = calls.filter((c) => c[k] === v); return [v, [l.filter((c) => c.kinds.length).length, l.length]]; }));
const kinds = {};
for (const h of hits) kinds[h.kind] = (kinds[h.kind] ?? 0) + 1;
const out = { calls: calls.length, flagged: calls.filter((c) => c.kinds.length).length, kinds, model: by('model'), shop: by('shop') };
writeFileSync(new URL('../data/survey.json', import.meta.url), `${JSON.stringify(out, null, 1)}\n`);
console.log(out);
