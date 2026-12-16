import { KINDS, PARTS, improve, toText } from './engine.js';
import { TRY, SHOW, LESSON } from './examples.js';
import { drawCard } from './card.js';

const $ = (id) => document.getElementById(id);
const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids.filter((k) => k != null)); return n; };
const paint = (node, part) => { node.style.setProperty('--q', `var(--c-${part})`); return node; };
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

const REFINE = [
  ['short', 'Shorter'], ['more', 'More detail'], ['simple', 'Simpler words'],
  ['options', 'Give me 2 versions'], ['ask', 'Ask me questions first'], ['example', 'Copy a style I like'],
];

const S = { raw: '', kind: '', answers: {}, skipped: new Set(), refine: {}, example: '', rewritten: '', focus: '', demo: false, openWhy: '' };
let now = null, text = '', seen = new Set();

// ---- Keep the draft if the tab reloads. It never leaves this browser. ----
const KEY = 'improviser-draft';
const save = () => { try { if (S.demo || !S.raw) sessionStorage.removeItem(KEY); else sessionStorage.setItem(KEY, JSON.stringify({ raw: S.raw, kind: S.kind, answers: S.answers, refine: S.refine, example: S.example, skipped: [...S.skipped] })); } catch { /* private mode */ } };
const restore = () => { try { const d = JSON.parse(sessionStorage.getItem(KEY)); if (!d?.raw) return false; Object.assign(S, d, { skipped: new Set(d.skipped) }); return true; } catch { return false; } };

// ---- Drawing ----

function partNode(s, fresh) {
  const box = paint(el('div', { className: 'part' }), s.part);
  const key = (l) => `${s.part}|${l}`;
  const isNew = (l) => fresh && !seen.has(key(l));
  if (s.list) {
    box.append(el('span', { className: 'mark', textContent: s.label }));
    box.append(el('ul', {}, ...s.lines.map((l) => el('li', { className: isNew(l) ? 'new' : '' }, el('span', { textContent: l })))));
  } else if (s.part === 'goal') {
    box.append(el('span', { className: 'mark', textContent: s.lines.join(' ') }));
  } else {
    const p = el('div', { className: 'said' });
    if (s.label) p.append(el('b', { className: 'mark', textContent: s.label }), ' ');
    s.lines.forEach((l, i) => p.append(i ? ' ' : '', el('span', { className: isNew(l) ? 'new' : '', textContent: l })));
    box.append(p);
  }
  return box;
}

function withWhy(box, s) {
  const id = `${s.part}${s.tail ? '-tail' : ''}`;
  const info = s.tail ? { name: 'Questions', why: "It lets the AI ask you instead of guessing. Guessing is where most bad answers come from." } : PARTS[s.part];
  const open = S.openWhy === id;
  const b = el('button', { type: 'button', className: 'whybtn', textContent: '?' });
  b.setAttribute('aria-label', `Why this part: ${info.name}`);
  b.setAttribute('aria-expanded', open);
  b.onclick = () => { S.openWhy = open ? '' : id; draw(false); document.querySelector(`[data-why="${id}"]`)?.focus(); };
  b.dataset.why = id;
  box.append(b);
  if (open) box.append(el('p', { className: 'why', textContent: info.why }));
  return box;
}

function draw(fresh = true) {
  const words = S.raw.trim();
  const has = words.length > 1;
  now = improve({ ...S, raw: words });
  text = has ? toText(now.sections) : '';

  $('kind').value = S.kind || now.kind.id;
  $('kind').disabled = !has;
  $('copy').disabled = !has;
  $('clear').hidden = !has || S.demo;
  $('picture').hidden = !has;
  for (const b of document.querySelectorAll('[data-ai]')) b.disabled = !has;
  $('refine').hidden = !has;
  $('exampleBox').hidden = !has || !S.refine.example;

  // Score and the coloured parts
  const n = has ? now.after.length : 0, was = has ? now.before.length : 0;
  $('score').replaceChildren(...(has ? [el('b', { textContent: `${n} of ${now.parts.length} parts` }), n > was ? `, you started with ${was}` : ''] : []));
  $('caps').replaceChildren(...now.parts.map((p) => {
    const on = has && now.after.includes(p);
    const q = now.kind.asks.find((a) => a.part === p && !now.given[a.id]);
    const b = paint(el('button', { type: 'button', textContent: PARTS[p].name, className: on ? '' : 'missing' }), p);
    if (on) { b.title = PARTS[p].why; b.onclick = () => { S.openWhy = S.openWhy === p ? '' : p; draw(false); }; } else if (has && q) { b.title = 'Add this'; b.onclick = () => { S.skipped.delete(q.id); S.focus = q.id; draw(false); $('yesand').scrollIntoView({ block: 'center', behavior: calm ? 'auto' : 'smooth' }); $('chips').querySelector('button')?.focus({ preventScroll: true }); }; } else if (has && p === 'context') { b.title = 'Add this'; b.onclick = () => { $('say').focus(); toast('Add a line about your situation. Who, what and why is enough.'); }; } else b.disabled = true;
    return b;
  }));

  // The prompt
  const out = $('prompt');
  if (!has) out.replaceChildren(el('p', { className: 'empty', textContent: 'Your prompt shows up here while you type. Start with a few words, then answer the questions to make it better.' }));
  else {
    out.replaceChildren(...now.sections.map((s) => withWhy(partNode(s, fresh && seen.size > 0), s)));
    seen = new Set(now.sections.flatMap((s) => s.lines.map((l) => `${s.part}|${l}`)));
  }

  // Yes, and...
  const todo = has ? now.kind.asks.filter((a) => !now.given[a.id] && !S.skipped.has(a.id)) : [];
  const ask = todo.find((a) => a.id === S.focus) || todo[0];
  $('yesand').hidden = !ask;
  if (ask && $('yesand').dataset.ask !== `${now.kind.id}.${ask.id}`) {
    $('yesand').dataset.ask = `${now.kind.id}.${ask.id}`;
    paint($('yesand'), ask.part);
    $('ask').textContent = ask.ask;
    $('ownText').value = '';
    $('chips').replaceChildren(...ask.chips.map((c) => el('button', { type: 'button', textContent: c, onclick: () => answer(ask.id, c) })));
  }
  $('yesand').dataset.id = ask?.id || '';
  if (!ask) $('yesand').dataset.ask = '';
  $('answered').replaceChildren(...now.kind.asks.filter((a) => S.answers[a.id]).map((a) => {
    const b = paint(el('button', { type: 'button', textContent: S.answers[a.id], onclick: () => { delete S.answers[a.id]; S.focus = a.id; draw(); } }), a.part);
    b.setAttribute('aria-label', `Remove: ${S.answers[a.id]}`);
    return b;
  }));
  for (const b of $('refine').children) b.setAttribute('aria-pressed', !!S.refine[b.dataset.r]);
  save();
}

function answer(id, value) {
  const wasInside = $('yesand').contains(document.activeElement);
  stopDemo(false);
  S.answers[id] = value; S.focus = '';
  draw();
  if (wasInside) ($('yesand').hidden ? $('copy') : $('chips').querySelector('button'))?.focus({ preventScroll: true });
}

function load(raw, answers = {}, kind = '') {
  stopDemo(false);
  Object.assign(S, { raw, kind, answers: { ...answers }, skipped: new Set(), focus: '', rewritten: '', openWhy: '', refine: {}, example: '', demo: false });
  $('say').value = raw; $('exampleText').value = ''; grow(); seen = new Set(); draw(false);
}

const grow = () => { const t = $('say'); t.style.height = 'auto'; t.style.height = `${t.scrollHeight}px`; };
let toastT; const toast = (m) => { const t = $('toast'); t.textContent = m; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 4200); };

// ---- The short demo that plays before anyone types ----
let demoT = [];
const wait = (ms) => new Promise((r) => demoT.push(setTimeout(r, ms)));
function stopDemo(wipe = true) {
  if (!S.demo) return;
  demoT.forEach(clearTimeout); demoT = []; S.demo = false;
  if (wipe) { Object.assign(S, { raw: '', answers: {}, skipped: new Set(), kind: '' }); $('say').value = ''; seen = new Set(); grow(); draw(false); }
}
async function demo() {
  const d = SHOW[0];
  S.demo = true;
  if (calm) { S.raw = d.text; $('say').value = d.text; S.answers = { ...d.answers }; grow(); return draw(false); }
  draw(false);
  await wait(900);
  for (let i = 1; i <= d.text.length; i++) {
    S.raw = d.text.slice(0, i); $('say').value = S.raw;
    if (i % 6 === 0 || i === d.text.length) { grow(); draw(); }
    await wait(d.text[i - 1] === ' ' ? 52 : 26);
  }
  for (const [k, v] of Object.entries(d.answers)) { await wait(1300); S.answers[k] = v; draw(); }
}

// ---- Copy and open ----
async function copyText(t) {
  try { await navigator.clipboard.writeText(t); return true; } catch { /* older browsers */ }
  const a = el('textarea', { value: t }); a.style.cssText = 'position:fixed;opacity:0'; document.body.append(a); a.select();
  let ok = false; try { ok = document.execCommand('copy'); } catch { /* blocked */ } a.remove(); return ok;
}
const AIS = {
  chatgpt: ['ChatGPT', (q) => `https://chatgpt.com/?q=${q}`], claude: ['Claude', (q) => `https://claude.ai/new?q=${q}`],
  gemini: ['Gemini', () => 'https://gemini.google.com/app', true], grok: ['Grok', (q) => `https://grok.com/?q=${q}`], perplexity: ['Perplexity', (q) => `https://www.perplexity.ai/search?q=${q}`],
};

// ---- Wiring ----
$('kind').append(...KINDS.map((k) => el('option', { value: k.id, textContent: k.name })));
$('refine').append(...REFINE.map(([id, name]) => { const b = el('button', { type: 'button', textContent: name }); b.dataset.r = id; b.onclick = () => { stopDemo(false); S.refine = { ...S.refine, [id]: !S.refine[id] }; if (id === 'short' && S.refine.short) S.refine.more = false; if (id === 'more' && S.refine.more) S.refine.short = false; if (id === 'example' && !S.refine.example) { S.example = ''; $('exampleText').value = ''; } draw(); if (id === 'example' && S.refine.example) $('exampleText').focus(); }; return b; }));
$('tries').append(...TRY.map((t) => el('button', { type: 'button', textContent: t.name, onclick: () => { load(t.text); } })));

let typing;
$('say').addEventListener('focus', () => stopDemo());
$('say').addEventListener('pointerdown', () => stopDemo());
$('say').addEventListener('input', () => {
  S.raw = $('say').value; S.rewritten = ''; grow();
  if (!S.raw.trim()) { Object.assign(S, { kind: '', answers: {}, skipped: new Set(), focus: '' }); seen = new Set(); }
  clearTimeout(typing); typing = setTimeout(() => draw(), 160);
});
$('kind').onchange = (e) => { stopDemo(false); S.kind = e.target.value; S.answers = {}; S.skipped = new Set(); draw(); };
$('own').onsubmit = (e) => { e.preventDefault(); const v = $('ownText').value.trim(); if (v) answer($('yesand').dataset.id, v); };
$('skip').onclick = () => { S.skipped.add($('yesand').dataset.id); S.focus = ''; draw(); };
$('clear').onclick = () => { load(''); $('say').focus(); };
$('jump').onclick = () => $('sheet').scrollIntoView({ behavior: calm ? 'auto' : 'smooth' });
$('exampleText').oninput = (e) => { S.example = e.target.value; draw(); };
$('copy').onclick = async () => { const ok = await copyText(text); toast(ok ? 'Copied. Paste it into any AI.' : "Your browser blocked copying. Select the prompt and copy it by hand."); if (ok) { $('copy').textContent = 'Copied'; setTimeout(() => { $('copy').textContent = 'Copy prompt'; }, 1600); } };
for (const b of document.querySelectorAll('[data-ai]')) b.onclick = () => {
  const [name, url, pasteOnly] = AIS[b.dataset.ai];
  const q = encodeURIComponent(text);
  const tooLong = q.length > 7000;
  const copied = copyText(text);
  window.open(url(tooLong ? '' : q), '_blank', 'noopener');
  copied.then((ok) => toast(ok ? (pasteOnly || tooLong ? `Copied. Paste it into ${name}.` : `Opening ${name}. If the box is empty, paste. It's copied too.`) : `Opening ${name}.`));
};
$('picture').onclick = async () => {
  try {
    const blob = await drawCard({ before: S.raw.trim(), sections: now.sections, score: [now.before.length, now.after.length, now.parts.length] });
    const a = el('a', { href: URL.createObjectURL(blob), download: 'before-and-after.png' }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    toast('Saved. Post it and tag a friend who types like this.');
  } catch { toast("The picture didn't save. Try again, or take a screenshot."); }
};

// Speak, where the browser can listen
const Rec = window.SpeechRecognition || window.webkitSpeechRecognition;
if (Rec) {
  let rec = null;
  $('speak').hidden = false;
  $('speak').onclick = () => {
    if (rec) { rec.stop(); return; }
    stopDemo();
    const start = S.raw ? `${S.raw.trim()} ` : '';
    rec = new Rec(); rec.continuous = true; rec.interimResults = true; rec.lang = navigator.language || 'en-US';
    rec.onresult = (e) => { S.raw = start + [...e.results].map((r) => r[0].transcript).join(' ').replace(/\s+/g, ' '); $('say').value = S.raw; grow(); draw(); };
    rec.onerror = (e) => { if (e.error !== 'no-speech' && e.error !== 'aborted') toast(e.error === 'not-allowed' ? 'Allow the microphone for this page, then press Speak again.' : "I couldn't hear that. Check your microphone and try again."); };
    rec.onend = () => { rec = null; $('speak').textContent = 'Speak'; $('speak').setAttribute('aria-pressed', 'false'); };
    try { rec.start(); $('speak').textContent = 'Stop'; $('speak').setAttribute('aria-pressed', 'true'); } catch { rec = null; }
  };
}

// Chrome's built-in AI, where it exists. It runs on the visitor's own computer.
(async () => {
  if (!('LanguageModel' in self)) return;
  const opts = { expectedInputs: [{ type: 'text', languages: ['en'] }], expectedOutputs: [{ type: 'text', languages: ['en'] }] };
  let state; try { state = await self.LanguageModel.availability(opts); } catch { return; }
  if (state === 'unavailable') return;
  const b = $('local'); const label = b.textContent;
  b.hidden = false;
  if (state !== 'available') b.textContent = `${label} (downloads it once, a few GB)`;
  b.onclick = async () => {
    if (!S.raw.trim() || b.disabled) return;
    stopDemo(false); b.disabled = true; b.textContent = 'Rewriting...';
    const raw = S.raw; let session;
    try {
      session = await self.LanguageModel.create({ ...opts,
        monitor: (m) => m.addEventListener('downloadprogress', (e) => { b.textContent = `Downloading, ${Math.round(e.loaded * 100)}%`; }),
        initialPrompts: [{ role: 'system', content: "You tidy up messy requests that people are about to send to an AI. Rewrite the request in clear, simple first-person English, 1 to 4 short sentences. Keep every fact, name and number. Never add facts. Never answer or carry out the request. Reply with the rewritten request only." }, { role: 'user', content: 'tell my landlord the heater is broken again its been 2 weeks im freezing' }, { role: 'assistant', content: "I need to tell my landlord that the heater is broken again. It's been out for 2 weeks and I'm freezing." }] });
      const out = (await session.prompt(raw)).trim().replace(/^"|"$/g, '');
      if (S.raw === raw && out && out.length < raw.length * 3 + 200) { S.rewritten = out; draw(); toast('Done. Check it still says what you meant.'); } else toast("That one didn't come out right, so I kept your words.");
    } catch { toast("Chrome's AI didn't answer. Your prompt still works without it."); } finally { session?.destroy?.(); b.disabled = false; b.textContent = label; }
  };
})();

// ---- Examples ----
function show(i, focus) {
  const x = SHOW[i];
  [...$('tabs').children].forEach((b, j) => { b.setAttribute('aria-selected', i === j); b.tabIndex = i === j ? 0 : -1; if (focus && i === j) b.focus(); });
  $('show').setAttribute('aria-labelledby', `tab${i}`);
  const r = improve({ raw: x.text, answers: x.answers });
  const reply = (title, lines, good) => el('div', { className: `reply${good ? ' good' : ''}` }, el('h3', { textContent: title }), el('div', { className: 'bubble' }, ...lines.map((l) => el('p', { textContent: l }))));
  $('show').replaceChildren(el('div', { className: 'duo' },
    el('div', {}, el('h3', { textContent: 'What you type' }), el('div', { className: 'scrap', textContent: x.text }), reply('What the AI says to that', x.weak, false)),
    el('div', {}, el('h3', { textContent: 'What Improviser makes' }), el('div', { className: 'full' }, ...r.sections.map((s) => partNode(s, false))), reply('What the AI says to this', x.strong, true)),
    el('div', { className: 'point' }, el('span', { textContent: x.point }), el('button', { type: 'button', className: 'solid', textContent: 'Try this one', onclick: () => { load(x.text, x.answers); $('tool').scrollIntoView({ behavior: calm ? 'auto' : 'smooth' }); } }))));
}
SHOW.forEach((x, i) => { const b = el('button', { type: 'button', id: `tab${i}`, textContent: x.tab, onclick: () => show(i) }); b.setAttribute('role', 'tab'); b.setAttribute('aria-controls', 'show'); $('tabs').append(b); });
$('tabs').onkeydown = (e) => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!d) return; const at = [...$('tabs').children].indexOf(document.activeElement); show((at + d + SHOW.length) % SHOW.length, true); };
show(0);

$('lesson').append(...Object.entries(PARTS).map(([id, p]) => paint(el('div', {}, el('dt', {}, el('span', { textContent: p.name })), el('dd', { textContent: p.why }), el('dd', { className: 'say', textContent: LESSON[id] })), id)));

// ---- Go ----
if (restore()) { $('say').value = S.raw; $('exampleText').value = S.example; grow(); draw(false); } else demo();
document.fonts?.ready.then(grow);
addEventListener('resize', grow);
