import { KINDS, PARTS, improve, toText, detect } from './engine.js';
import { SHOW, LESSON } from './examples.js';
import { TYPES, typeIcon } from './types.js';
import { drawCard } from './card.js';

const $ = (id) => document.getElementById(id);
const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids.filter((k) => k != null)); return n; };
const paint = (node, part) => { node.style.setProperty('--q', `var(--c-${part})`); return node; };
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const touch = matchMedia('(pointer: coarse)').matches;
const wide = matchMedia('(min-width: 900px)');
const ease = calm ? 'auto' : 'smooth';
const typeOf = (id) => TYPES.find((t) => t.id === id);
const capital = (s) => s.charAt(0).toUpperCase() + s.slice(1);

const REFINE = [['short', 'Shorter'], ['more', 'More detail'], ['simple', 'Simpler words']];
const REFINE2 = [['options', 'Give me 2 versions'], ['ask', 'Ask me questions first'], ['example', 'Copy a style I like']];

const S = { raw: '', kind: '', answers: {}, skipped: new Set(), refine: {}, example: '', rewritten: '' };
let now = null, text = '', copied = '', seen = new Set(), rec = null, own = false;

// ---- Keep the draft if the tab reloads. It never leaves this browser. ----
const KEY = 'improviser-draft';
const save = () => { try { if (!S.raw) sessionStorage.removeItem(KEY); else sessionStorage.setItem(KEY, JSON.stringify({ raw: S.raw, kind: S.kind, answers: S.answers, refine: S.refine, example: S.example, skipped: [...S.skipped] })); } catch { /* private mode */ } };
const restore = () => { try { const d = JSON.parse(sessionStorage.getItem(KEY)); if (!d?.raw) return false; Object.assign(S, d, { skipped: new Set(d.skipped) }); return true; } catch { return false; } };

// ---- The sliding row of types ----
const row = $('types'), track = $('track');
row.append(...TYPES.map((t, i) => {
  const b = el('button', { type: 'button', className: 'type', tabIndex: i ? -1 : 0, innerHTML: typeIcon(t) });
  b.append(el('span', { textContent: t.name }));
  b.dataset.kind = t.id;
  b.setAttribute('aria-pressed', 'false');
  b.onclick = (e) => {
    pick(t.id);
    // With a mouse, the next thing is typing, so put the cursor there. On a phone that would throw the keyboard up.
    if (!touch && e.detail) $('say').focus({ preventScroll: true });
  };
  return b;
}));
const tab = (id) => row.querySelector(`[data-kind="${id}"]`);
const reveal = (b) => { if (b) track.scrollTo({ left: b.offsetLeft - (track.clientWidth - b.offsetWidth) / 2, behavior: ease }); };
const edges = () => { const s = $('slider'); s.classList.toggle('left', track.scrollLeft > 6); s.classList.toggle('right', track.scrollLeft < track.scrollWidth - track.clientWidth - 6); };
track.addEventListener('scroll', edges, { passive: true });
$('back').onclick = () => track.scrollBy({ left: -track.clientWidth * .75, behavior: ease });
$('next').onclick = () => track.scrollBy({ left: track.clientWidth * .75, behavior: ease });
for (const b of [$('back'), $('next')]) b.onmousedown = (e) => e.preventDefault(); // keep the cursor in the pad
row.onkeydown = (e) => {
  const all = [...row.children], at = all.indexOf(document.activeElement);
  const to = { ArrowRight: at + 1, ArrowLeft: at - 1, Home: 0, End: all.length - 1 }[e.key];
  if (to === undefined || at < 0) return;
  e.preventDefault();
  const b = all[(to + all.length) % all.length];
  all.forEach((x) => { x.tabIndex = x === b ? 0 : -1; });
  b.focus({ preventScroll: true }); reveal(b);
};

function pick(id) {
  if (S.kind !== id) { S.kind = id; S.answers = {}; S.skipped = new Set(); own = false; }
  draw(); reveal(tab(id));
}

// If someone taps Image, then types an email, say so. Only speak up when the words clearly point elsewhere.
const points = (id, t) => KINDS.find((k) => k.id === id).match.reduce((n, [re, w]) => n + (re.test(t) ? w : 0), 0);
function better(words) {
  if (!S.kind || S.kind === 'summary' || S.kind === 'general' || words.split(/\s+/).length > 60) return null;
  const t = words.toLowerCase(), d = detect(words);
  return d.id !== S.kind && d.id !== 'general' && points(S.kind, t) === 0 && points(d.id, t) >= 4 ? typeOf(d.id) : null;
}

// ---- Drawing ----

// The prompt on screen is exactly what gets copied, as plain text with bold labels.
function promptNodes(fresh) {
  const line = (l, tag = 'span') => el(tag, { className: fresh && seen.size && !seen.has(l) ? 'new' : '', textContent: l });
  const flat = now.sections.every((s) => !s.label) || now.sections.some((s) => s.short);
  if (flat) return [el('p', { textContent: text })];
  return now.sections.map((s) => (s.list
    ? el('div', {}, el('p', {}, el('b', { textContent: `${s.label}:` })), el('ul', {}, ...s.lines.map((l) => line(l, 'li'))))
    : el('p', {}, s.label ? el('b', { textContent: `${s.label}: ` }) : null, ...s.lines.flatMap((l, i) => (i ? [' ', line(l)] : [line(l)])))));
}

const fade = () => { const p = $('prompt'); p.classList.toggle('all', p.scrollTop + p.clientHeight > p.scrollHeight - 12); };
$('prompt').addEventListener('scroll', fade, { passive: true });
const put = (id, t) => { if ($(id).textContent !== t) $(id).textContent = t; };

function draw(fresh = false) {
  const words = S.raw.trim();
  const has = words.length > 2;
  const count = words ? words.split(/\s+/).length : 0;
  now = improve({ ...S, raw: words });
  text = has ? toText(now.sections) : '';

  // The row: what's picked, and who picked it
  const auto = has && !S.kind && now.kind.id !== 'general' ? now.kind.id : '';
  const on = S.kind || auto;
  for (const b of row.children) b.setAttribute('aria-pressed', b.dataset.kind === on);
  const other = has ? better(words) : null;
  put('pickText', other ? (wide.matches ? `You picked ${typeOf(S.kind).name}, but your words look like ${other.like}.` : `Looks more like ${other.name}.`)
    : auto ? `We picked ${typeOf(auto).name} for you. Wrong? Pick another.`
      : has && S.kind ? `You picked ${typeOf(S.kind).name}. Pick another to change it.`
        : S.kind ? `You picked ${typeOf(S.kind).name}. Now say it in your own words.`
          : count > 3 ? 'No need to pick one. Pick one only if it fits.'
            : 'What do you need? Pick one, or just type.');
  $('switch').hidden = $('fresh').hidden = !other;
  if (other) { $('switch').textContent = `Switch to ${other.name}`; $('switch').onclick = () => { pick(other.id); tab(other.id).focus({ preventScroll: true }); }; }

  // The pad
  const eg = S.kind ? typeOf(S.kind).example : '';
  $('ghost').hidden = !!S.raw;
  put('hint', rec ? 'Listening. Say what you need.' : eg ? 'Write it messy, like this:' : touch ? "Tap here and type what you want. Messy is fine." : "Type what you want here. Messy is fine.");
  put('eg', eg); $('eg').hidden = !eg || !!rec; $('use').hidden = !!rec; put('use', eg ? 'Use this example' : 'Show me an example');
  $('clear').hidden = !S.raw;

  // The result
  $('empty').hidden = has; $('result').hidden = !has; $('better').hidden = !has; $('bar').hidden = !has;
  put('ready', has ? 'Your prompt is ready' : '');
  const finished = /What I want back:/.test(words) && /\n/.test(words);
  $('note').hidden = !(finished || (has && count < 3 && !Object.keys(S.answers).length));
  if (!$('note').hidden) put('note', finished ? 'You pasted a prompt that was already finished. Clear it and say what you want in your own words.' : 'It gets better with a few more words.');
  if (has) {
    $('prompt').replaceChildren(...promptNodes(fresh));
    seen = new Set(now.sections.flatMap((s) => s.lines));
    drawBetter();
  } else { seen = new Set(); $('prompt').replaceChildren(); }
  drawBar(); save(); place(); fade();
}

function drawBar() {
  put('first', now.kind.id === 'video' ? 'Then paste it into Kling, Veo or any video AI.' : 'Then paste it into ChatGPT or any other AI.');
  const same = !!text && copied === text;
  $('bar').classList.toggle('done', same);
  $('then').hidden = !same;
  $('again').hidden = same || !copied || !text;
  $('first').hidden = same || !!copied;
  put('copyText', same ? 'Copied' : 'Copy prompt');
  if (same) {
    const extra = { summary: 'the text', codefix: 'your code' }[now.kind.id] || (/I'll paste my /.test(text) ? 'your text' : /I'll paste the job ad/.test(text) ? 'the job ad' : /I'll paste a few example rows/.test(text) ? 'a few rows' : '');
    const mac = /Mac/.test(navigator.platform);
    put('how', now.kind.id === 'video' ? 'Now paste it into Kling, Veo or whatever makes your video.' : `${touch ? 'Now open your AI, hold your finger in its box and tap Paste.' : `Now open your AI and press ${mac ? 'Command' : 'Ctrl'} + V.`}${extra ? ` Add ${extra} under it.` : ''}`);
  }
}

function drawBetter() {
  // One question at a time, only ones they haven't answered
  // How it sounds comes first, because that's what people reach for ("make it funny").
  const ask = [...now.kind.asks].sort((a, b) => (b.id === 'tone') - (a.id === 'tone')).find((a) => !now.given[a.id] && !S.skipped.has(a.id));
  const key = ask ? `${now.kind.id}.${ask.id}` : '';
  const had = Object.keys(S.answers).length;
  const box = $('sharpen');
  if (box.dataset.ask !== key || (key && !$('chips').children.length)) {
    box.dataset.ask = key; box.dataset.id = ask?.id || ''; own = false; $('ownText').value = '';
    $('chips').replaceChildren(...(ask ? ask.chips.map((c) => el('button', { type: 'button', textContent: c, onclick: () => answer(ask.id, c) })) : []));
    $('mine').setAttribute('aria-expanded', 'false');
  }
  put('ask', ask ? capital(ask.ask) : had ? "That's everything. Your prompt is ready to copy." : 'Nothing to add. Your prompt is ready to copy.');
  $('askOpt').hidden = $('asktools').hidden = !ask;
  $('own').hidden = !ask || !own;
  $('answered').replaceChildren(...now.kind.asks.filter((a) => S.answers[a.id]).map((a) => {
    const b = el('button', { type: 'button', textContent: S.answers[a.id], onclick: () => change(() => { delete S.answers[a.id]; }, 'chips') });
    b.setAttribute('aria-label', `Added: ${S.answers[a.id]}. Press to remove.`);
    return b;
  }));

  // Hide switches that do nothing for this kind (an image prompt has no short version, for example)
  for (const b of document.querySelectorAll('[data-r]')) {
    const r = b.dataset.r, isOn = !!S.refine[r];
    b.setAttribute('aria-pressed', isOn);
    b.hidden = !isOn && (now.kind.paragraph ? r !== 'more' : false);
  }
  $('exampleBox').hidden = !S.refine.example || !!now.kind.paragraph;

  const parts = [...new Set(now.sections.map((s) => (s.tail ? 'tail' : s.part)))];
  $('whyList').replaceChildren(...parts.map((p) => { const i = p === 'tail' ? { name: 'Questions', why: 'It lets the AI ask you instead of guessing. Guessing is where most bad answers come from.' } : PARTS[p]; return el('div', {}, el('dt', { textContent: i.name }), el('dd', { textContent: i.why })); }));
}

// For every optional change: update, show what's new, and keep the thing they tapped under their finger.
function change(fn = () => {}, focusIn = '') {
  const a = $('better'), inside = a.contains(document.activeElement), hold = document.activeElement?.closest('#quick') || a, y = hold.getBoundingClientRect().top;
  fn(); draw(true);
  const moved = hold.getBoundingClientRect().top - y;
  if (Math.abs(moved) > 1) scrollBy({ top: moved, behavior: 'instant' });
  if (inside && focusIn && !a.contains(document.activeElement)) ($(focusIn).querySelector('button') || $('copy')).focus({ preventScroll: true });
  say('Your prompt is updated.');
}
const answer = (id, value) => change(() => { S.answers[id] = value; }, 'chips');

function load(raw, answers = {}, kind = '') {
  Object.assign(S, { raw, kind, answers: { ...answers }, skipped: new Set(), rewritten: '', refine: {}, example: '' });
  own = false; copied = ''; $('say').value = raw; $('exampleText').value = ''; seen = new Set(); $('prompt').scrollTop = 0; draw(); grow(); settle();
}

// On phones the box grows with the words, and the line being typed stays above the copy bar. On desktop it fills the pad.
const grow = () => {
  const t = $('say');
  if (wide.matches) { t.style.height = ''; return; }
  t.style.minHeight = '0'; t.style.height = '0'; const words = t.scrollHeight; t.style.minHeight = ''; t.style.height = `${words}px`; t.dataset.words = words;
  keepCaret();
};
function keepCaret() {
  const t = $('say');
  if (!touch || wide.matches || document.activeElement !== t || t.selectionEnd !== t.value.length || $('bar').hidden) return;
  const over = t.getBoundingClientRect().top + Math.min(+t.dataset.words || 0, t.clientHeight) + 8 - $('bar').getBoundingClientRect().top;
  if (over > 0) scrollBy({ top: over, behavior: 'instant' });
}
let settleT, rowUsed = 0; for (const e of ['pointerdown', 'wheel', 'touchmove']) track.addEventListener(e, () => { rowUsed = Date.now(); }, { passive: true });
const settle = () => { clearTimeout(settleT); settleT = setTimeout(() => { if (Date.now() - rowUsed < 2500) return; const b = row.querySelector('[aria-pressed=true]'); if (!b) return; const x = b.offsetLeft - track.scrollLeft; if (x < 20 || x + b.offsetWidth > track.clientWidth - 40) reveal(b); }, 350); };
let toastT; const toast = (m, undo) => { const t = $('toast'); $('toastText').textContent = m; $('undo').hidden = !undo; $('undo').onclick = () => { t.classList.remove('on'); undo(); }; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), undo ? 15000 : 6000); };
const say = (m) => { const n = $('live'); n.textContent = ''; setTimeout(() => { n.textContent = m; }, 60); };

// ---- The copy bar ----
// Phones: it sits at the bottom of the screen, above the keyboard, and points to the prompt while that's out of sight.
function place() {
  const bar = $('bar'), vv = window.visualViewport;
  const hiddenBelow = vv && !wide.matches ? Math.max(0, innerHeight - vv.height - vv.offsetTop) : 0;
  const kb = hiddenBelow > 120 && vv.scale < 1.05 ? hiddenBelow : 0;
  bar.style.transform = kb ? `translateY(${-kb}px)` : '';
  if (bar.hidden) return;
  const bottom = innerHeight - kb;
  const top = $('prompt').getBoundingClientRect().top;
  $('peek').hidden = wide.matches || !$('then').hidden || bottom < 330 || top < bottom - 130;
}
let ticking = false; const placeSoon = () => { if (!ticking) { ticking = true; requestAnimationFrame(() => { ticking = false; place(); }); } };
addEventListener('scroll', placeSoon, { passive: true });
window.visualViewport?.addEventListener('resize', placeSoon); window.visualViewport?.addEventListener('scroll', placeSoon);
new ResizeObserver(() => { document.documentElement.style.setProperty('--bar', `${$('bar').offsetHeight}px`); placeSoon(); }).observe($('bar'));

function showResult() {
  $('say').blur();
  setTimeout(() => $('sheet').scrollIntoView({ behavior: ease, block: 'start' }), touch ? 120 : 0);
}
$('see').onclick = showResult;

async function copyText(t) {
  try { await navigator.clipboard.writeText(t); return true; } catch { /* older browsers */ }
  const back = document.activeElement, a = el('textarea', { value: t, readOnly: true }); a.style.cssText = 'position:fixed;top:0;opacity:0;font-size:16px'; document.body.append(a); a.select(); a.setSelectionRange(0, t.length);
  let ok = false; try { ok = document.execCommand('copy'); } catch { /* blocked */ } a.remove(); back?.focus?.({ preventScroll: true }); return ok;
}
let copiedAt = 0;
async function copy() {
  if (!text) return;
  const t = text, ok = await copyText(t);
  if (!ok) { const r = document.createRange(); r.selectNodeContents($('prompt')); getSelection().removeAllRanges(); getSelection().addRange(r); $('sheet').scrollIntoView({ behavior: ease }); toast(touch ? 'Your browser blocked copying. Press and hold the prompt, then tap Copy.' : 'Your browser blocked copying. The prompt is selected, so press Ctrl and C together.'); return; }
  copied = t; copiedAt = Date.now(); drawBar(); place(); say('Copied. Now open your AI and paste it.');
  const p = $('prompt'); p.classList.remove('flash'); void p.offsetWidth; p.classList.add('flash');
  if (!wide.matches) showResult();
}
$('copy').onclick = copy;

const AIS = {
  chatgpt: ['ChatGPT', (q) => `https://chatgpt.com/?q=${q}`], claude: ['Claude', (q) => `https://claude.ai/new?q=${q}`],
  gemini: ['Gemini', () => 'https://gemini.google.com/app', true], grok: ['Grok', (q) => `https://grok.com/?q=${q}`]
};
for (const b of document.querySelectorAll('[data-ai]')) b.onclick = () => {
  if (Date.now() - copiedAt < 600) return; // a double tap on Copy shouldn't open anything
  const [name, url, pasteOnly] = AIS[b.dataset.ai];
  const q = encodeURIComponent(text), tooLong = q.length > 7000;
  const done = copyText(text);
  window.open(url(tooLong ? '' : q), '_blank', 'noopener');
  done.then((ok) => toast(!ok ? `Opening ${name}.` : pasteOnly || tooLong ? `Opening ${name}. Paste your prompt there.` : `Opening ${name}. If the box is empty, paste your prompt.`));
};

// ---- The pad: type, speak, paste ----
let typing;
const MAX = $('say').maxLength;
function setWords(t, now_ = false) {
  S.raw = t; S.rewritten = '';
  if (!t.trim()) { Object.assign(S, { answers: {}, skipped: new Set() }); copied = ''; }
  clearTimeout(typing);
  if (now_ || !t || !$('ghost').hidden) { draw(); settle(); } else typing = setTimeout(() => { draw(); settle(); keepCaret(); }, 160);
}
$('say').addEventListener('input', () => { grow(); setWords($('say').value); if ($('say').value.length >= MAX) toast(`That's the most we can take, ${MAX.toLocaleString('en')} letters. The rest was cut.`); });
$('say').addEventListener('keydown', (e) => {
  if (e.key !== 'Enter' || e.isComposing) return;
  if (e.ctrlKey || e.metaKey) { e.preventDefault(); clearTimeout(typing); draw(); copy(); } else if (touch && !e.shiftKey) { e.preventDefault(); clearTimeout(typing); draw(); if (text) showResult(); else $('say').blur(); }
});
if (touch) $('say').enterKeyHint = 'done';
// Phones: bring the row and the pad to the top, so the types, the words and Copy all fit above the keyboard.
$('say').addEventListener('focus', () => { if (touch && !wide.matches) setTimeout(() => { if (document.activeElement === $('say') && S.raw.length < 200) scrollTo({ top: $('editor').getBoundingClientRect().top + scrollY, behavior: ease }); }, 320); });

let shown = 0, clearedAt = 0;
$('use').onclick = () => { if (touch && Date.now() - clearedAt < 600) return; const k = S.kind; load(k ? typeOf(k).example : TYPES[shown++ % 8].example, {}, k); if (!touch) $('say').focus({ preventScroll: true }); };
$('fresh').onclick = () => { const k = S.kind; $('clear').click(); pick(k); };
$('clear').onclick = () => {
  clearedAt = Date.now();
  if (rec) rec.abort();
  const was = { ...S, answers: { ...S.answers }, refine: { ...S.refine }, skipped: new Set(S.skipped) };
  load(''); toast('Cleared.', () => { Object.assign(S, was); $('say').value = S.raw; $('exampleText').value = S.example; draw(); grow(); settle(); });
  if (!touch) $('say').focus({ preventScroll: true }); else $('editor').scrollIntoView({ behavior: ease }); };

function add(t) {
  const before = S.raw.trim();
  const all = before ? `${before}\n${t.trim()}` : t.trim();
  if (all.length > MAX) toast(`That's the most we can take, ${MAX.toLocaleString('en')} letters. The rest was cut.`);
  $('say').value = all.slice(0, MAX); setWords($('say').value, true); grow();
}
$('paste').onclick = async () => {
  let t;
  try { t = await navigator.clipboard.readText(); } catch {
    $('say').focus();
    return toast(touch ? 'Press and hold in the yellow box, then tap Paste.' : `Press ${/Mac/.test(navigator.platform) ? 'Command' : 'Ctrl'} and V together to paste.`);
  }
  if (!t.trim()) return toast('Nothing to paste yet. Copy some words first, then press Paste.');
  if (copied && t.trim() === copied.trim()) return toast("That's the prompt you just copied. Paste it into your AI app, like ChatGPT.");
  add(t);
};

const Rec = window.SpeechRecognition || window.webkitSpeechRecognition;
if (!Rec && !touch) $('speak').hidden = true;
$('speak').onclick = () => {
  if (!Rec) { $('say').focus(); return toast('Tap the small microphone on your keyboard, then talk.'); }
  if (rec) return rec.stop();
  const start = S.raw.trim() ? `${S.raw.trim()} ` : '';
  let heard = false;
  rec = new Rec(); rec.continuous = true; rec.interimResults = true; rec.lang = navigator.language || 'en-US';
  rec.onresult = (e) => {
    // Some phones send the whole sentence again each time, so replace a piece that only got longer.
    const bits = [];
    for (const r of e.results) { const t = r[0].transcript.trim(); if (!t) continue; if (bits.length && t.toLowerCase().startsWith(bits.at(-1).toLowerCase())) bits[bits.length - 1] = t; else bits.push(t); }
    if (bits.length) heard = true;
    $('say').value = (start + bits.join(' ')).slice(0, MAX); setWords($('say').value, true); grow();
  };
  rec.onerror = (e) => { if (e.error === 'aborted') heard = true; else if (e.error !== 'no-speech') { heard = true; toast(e.error === 'not-allowed' ? 'Allow the microphone for this page, then press Speak again.' : "We couldn't hear that. Check your microphone and try again, or type it."); } };
  rec.onend = () => { rec = null; listening(false); draw(); if (!heard) toast("We didn't hear anything. Press Speak and try again."); };
  try { rec.start(); listening(true); } catch { rec = null; } draw();
};
function listening(on) { $('speak').setAttribute('aria-pressed', on); $('speak').querySelector('span').textContent = on ? 'Stop' : 'Speak'; }

// ---- Want it even better? ----
const toggle = ([id, name]) => {
  const b = el('button', { type: 'button', textContent: name }); b.dataset.r = id;
  b.onclick = () => {
    change(() => {
      S.refine = { ...S.refine, [id]: !S.refine[id] };
      if (id === 'short' && S.refine.short) S.refine.more = false;
      if (id === 'more' && S.refine.more) S.refine.short = false;
      if (id === 'example' && !S.refine.example) { S.example = ''; $('exampleText').value = ''; }
    });
    if (id === 'example' && S.refine.example) $('exampleText').focus();
  };
  return b;
};
$('refine').append(...REFINE.map(toggle)); $('refine2').append(...REFINE2.map(toggle));
$('mine').onclick = () => { own = !own; $('own').hidden = !own; $('mine').setAttribute('aria-expanded', own); if (own) $('ownText').focus({ preventScroll: wide.matches }); };
$('skip').onclick = () => { const id = $('sharpen').dataset.id; change(() => { S.skipped.add(id); }); };
$('own').onsubmit = (e) => { e.preventDefault(); const v = $('ownText').value.trim(); if (v) answer($('sharpen').dataset.id, v); else $('ownText').focus(); };
$('exampleText').oninput = (e) => { S.example = e.target.value; change(); };
// ---- Share the before and after ----
let pic = null;
const SITE = 'https://tahamaknoo.github.io/improviser/';
const shareText = () => { const mess = S.raw.trim().replace(/\s+/g, ' '); return `I typed: "${mess.length > 90 ? `${mess.slice(0, 87).trim()}...` : mess}"\n\nIt turned into this. Free, no sign-up:`; };
$('picture').onclick = async () => {
  try {
    pic = await drawCard({ before: S.raw.trim(), sections: now.sections });
    if ($('shareImg').src) URL.revokeObjectURL($('shareImg').src);
    $('shareImg').src = URL.createObjectURL(pic);
    const f = new File([pic], 'before-and-after.png', { type: 'image/png' });
    $('shareNow').hidden = !(touch && navigator.canShare?.({ files: [f] }));
    $('shareNow').onclick = () => navigator.share({ files: [f], text: `${shareText()} ${SITE}` }).catch(() => {});
    $('share').showModal();
  } catch { toast("The picture didn't work. Try again, or take a screenshot."); }
};
$('shareSave').onclick = () => { const a = el('a', { href: $('shareImg').src, download: 'before-and-after.png' }); a.click(); $('shareSave').textContent = 'Saved'; setTimeout(() => { $('shareSave').textContent = 'Save picture'; }, 2500); };
$('shareX').onclick = async () => {
  let ok = false; try { await navigator.clipboard.write([new ClipboardItem({ 'image/png': pic })]); ok = true; } catch { /* some browsers can't copy pictures */ }
  window.open(`https://x.com/intent/post?text=${encodeURIComponent(shareText())}&url=${encodeURIComponent(SITE)}`, '_blank', 'noopener');
  put('shareHow', ok ? `The picture is copied. Paste it into your post${touch ? '.' : ` with ${/Mac/.test(navigator.platform) ? 'Command' : 'Ctrl'} + V.`}` : 'Save the picture too, then add it to your post.');
};
$('share').onclick = (e) => { if (e.target === $('share')) $('share').close(); };
$('share').onclose = () => put('shareHow', "The picture shows your words, so check you're happy for people to see them.");

// On a phone, Shorter and friends sit right above the prompt, where people look for them.
const home = () => { (wide.matches ? $('quickDesk') : $('quickPhone')).append($('quick')); };
home(); wide.addEventListener('change', () => { home(); draw(); });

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
    b.disabled = true; b.textContent = 'Rewriting...';
    const raw = S.raw; let session;
    try {
      session = await self.LanguageModel.create({ ...opts,
        monitor: (m) => m.addEventListener('downloadprogress', (e) => { b.textContent = `Downloading, ${Math.round(e.loaded * 100)}%`; }),
        initialPrompts: [{ role: 'system', content: "You tidy up messy requests that people are about to send to an AI. Rewrite the request in clear, simple first-person English, 1 to 4 short sentences. Keep every fact, name and number. Never add facts. Never answer or carry out the request. Reply with the rewritten request only." }, { role: 'user', content: 'tell my landlord the heater is broken again its been 2 weeks im freezing' }, { role: 'assistant', content: "I need to tell my landlord that the heater is broken again. It's been out for 2 weeks and I'm freezing." }] });
      const out = (await session.prompt(raw)).trim().replace(/^"|"$/g, '');
      if (S.raw === raw && out && out.length < raw.length * 3 + 200) { S.rewritten = out; change(); toast('Done. Check it still says what you meant.'); } else toast("That one didn't come out right, so I kept your words.");
    } catch { toast("Chrome's AI didn't answer. Your prompt still works without it."); } finally { session?.destroy?.(); b.disabled = false; b.textContent = label; }
  };
})();

// ---- Examples ----
// Used by the examples further down the page
function partNode(s) {
  const box = paint(el('div', { className: 'part' }), s.part);
  if (s.list) box.append(el('span', { className: 'mark', textContent: s.label }), el('ul', {}, ...s.lines.map((l) => el('li', {}, el('span', { textContent: l })))));
  else if (s.part === 'goal') box.append(el('span', { className: 'mark', textContent: s.lines.join(' ') }));
  else {
    const p = el('div', { className: 'said' });
    if (s.label) p.append(el('b', { className: 'mark', textContent: s.label }), ' ');
    p.append(s.lines.join(' ')); box.append(p);
  }
  return box;
}

function show(i, focus) {
  const x = SHOW[i];
  [...$('tabs').children].forEach((b, j) => { b.setAttribute('aria-selected', i === j); b.tabIndex = i === j ? 0 : -1; if (focus && i === j) b.focus(); });
  $('show').setAttribute('aria-labelledby', `tab${i}`);
  const r = improve({ raw: x.text, answers: x.answers });
  const reply = (title, lines, good) => el('div', { className: `reply${good ? ' good' : ''}` }, el('h3', { textContent: title }), el('div', { className: 'bubble' }, ...lines.map((l) => el('p', { textContent: l }))));
  $('show').replaceChildren(el('div', { className: 'duo' },
    el('div', {}, el('h3', { textContent: 'What you type' }), el('div', { className: 'scrap', textContent: x.text }), reply('What the AI says to that', x.weak, false)),
    el('div', {}, el('h3', { textContent: 'What Improviser makes' }), el('div', { className: 'full' }, ...r.sections.map((s) => partNode(s))), reply('What the AI says to this', x.strong, true)),
    el('div', { className: 'point' }, el('span', { textContent: x.point }), el('button', { type: 'button', className: 'solid', textContent: 'Try this one', onclick: () => { load(x.text, x.answers); $('tool').scrollIntoView({ behavior: calm ? 'auto' : 'smooth' }); } }))));
}
SHOW.forEach((x, i) => { const b = el('button', { type: 'button', id: `tab${i}`, textContent: x.tab, onclick: () => show(i) }); b.setAttribute('role', 'tab'); b.setAttribute('aria-controls', 'show'); $('tabs').append(b); });
$('tabs').onkeydown = (e) => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!d) return; const at = [...$('tabs').children].indexOf(document.activeElement); show((at + d + SHOW.length) % SHOW.length, true); };
show(0);

$('lesson').append(...Object.entries(PARTS).map(([id, p]) => paint(el('div', {}, el('dt', {}, el('span', { textContent: p.name })), el('dd', { textContent: p.why }), el('dd', { className: 'say', textContent: LESSON[id] })), id)));

// ---- Go ----
if (restore()) { $('say').value = S.raw; $('exampleText').value = S.example; }
draw(); grow(); settle(); edges();
// On a computer people can start typing straight away
if (!touch && !S.raw && !location.hash) $('say').focus({ preventScroll: true });
document.fonts?.ready.then(() => { grow(); edges(); place(); });
addEventListener('resize', () => { grow(); edges(); placeSoon(); });
