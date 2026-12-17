// Turns a messy request into a strong prompt. Pure functions: no network, no AI, no storage.
import { KINDS, lower, cap } from './kinds.js';
import { VARIANTS } from './variants.js';
import { read, useWeights } from './reader.js';
import { WEIGHTS } from './weights.js';

export { KINDS };

export const PARTS = {
  goal: { name: 'What you want', why: 'The first line says exactly what to make. Vague asks get vague answers.' },
  context: { name: "What's going on", why: "AI can't see your life. Two lines of background beat ten clever words." },
  audience: { name: "Who it's for", why: 'The same answer should sound different for a boss, a child or an expert.' },
  tone: { name: 'How it sounds', why: "Leave this out and you get the default AI voice everyone can spot." },
  format: { name: 'What you get back', why: 'Say the shape and length you want, or you get an essay.' },
  rules: { name: 'What to avoid', why: 'A couple of clear limits stop the usual AI habits, like making things up.' },
  check: { name: 'A last check', why: 'Asking it to check its own work catches mistakes before you see them.' },
};
const ORDER = ['goal', 'context', 'audience', 'tone', 'format', 'rules', 'check'];
const LABEL = { context: "What it's about", audience: "Who it's for", tone: 'How it should sound', format: 'What I want back', rules: 'Rules', check: 'Before you answer' };

// ---- Cleaning up the words ----

const SHORT = { u: 'you', ur: 'your', r: 'are', pls: 'please', plz: 'please', thx: 'thanks', ty: 'thank you', bc: 'because', cuz: 'because', coz: 'because', becuase: 'because', w: 'with', wanna: 'want to', gonna: 'going to', gotta: 'have to', gimme: 'give me', lemme: 'let me', dunno: "don't know", idk: "I don't know", im: "I'm", ive: "I've", id: "I'd", dont: "don't", doesnt: "doesn't", didnt: "didn't", cant: "can't", wont: "won't", isnt: "isn't", wasnt: "wasn't", arent: "aren't", havent: "haven't", hasnt: "hasn't", shouldnt: "shouldn't", couldnt: "couldn't", wouldnt: "wouldn't", thats: "that's", whats: "what's", hes: "he's", shes: "she's", theyre: "they're", youre: "you're", theres: "there's", lets: "let's", insta: 'Instagram', ig: 'Instagram', fb: 'Facebook', yt: 'YouTube', bday: 'birthday', biz: 'business', msg: 'message', ppl: 'people', tmrw: 'tomorrow', tmr: 'tomorrow', rn: 'right now', asap: 'as soon as possible', abt: 'about', pic: 'picture', pics: 'pictures', vid: 'video', vids: 'videos', alot: 'a lot', teh: 'the', thier: 'their', recieve: 'receive', definately: 'definitely', seperate: 'separate', tommorow: 'tomorrow', tomorow: 'tomorrow', wierd: 'weird', freind: 'friend', buisness: 'business', calender: 'calendar', restraunt: 'restaurant', gr8: 'great', b4: 'before', sth: 'something', smth: 'something', kinda: 'a bit', sorta: 'a bit' };
const NAMES = { instagram: 'Instagram', tiktok: 'TikTok', linkedin: 'LinkedIn', facebook: 'Facebook', twitter: 'Twitter', youtube: 'YouTube', whatsapp: 'WhatsApp', chatgpt: 'ChatGPT', google: 'Google', python: 'Python', javascript: 'JavaScript', react: 'React', excel: 'Excel', html: 'HTML', css: 'CSS', cv: 'CV', ai: 'AI', usa: 'USA', uk: 'UK', monday: 'Monday', tuesday: 'Tuesday', wednesday: 'Wednesday', thursday: 'Thursday', friday: 'Friday', saturday: 'Saturday', sunday: 'Sunday', japan: 'Japan', tokyo: 'Tokyo', paris: 'Paris', london: 'London', italy: 'Italy', rome: 'Rome', spain: 'Spain', india: 'India', dubai: 'Dubai', lagos: 'Lagos', nigeria: 'Nigeria', bali: 'Bali', english: 'English', spanish: 'Spanish', french: 'French', christmas: 'Christmas', iphone: 'iPhone', ipad: 'iPad', macbook: 'MacBook', samsung: 'Samsung', android: 'Android', nasa: 'NASA', pdf: 'PDF', api: 'API', seo: 'SEO', i: 'I' };
const FILLER = [/\b(do )?(you|u) know what i mean\b[?.!]*/gi, /\bif that makes sense\b/gi, /\bor (something|whatever|smth)( like that)?\b(?! else)/gi, /\b(lol|lmao|haha+|hehe+|tbh|ngl|fr|omg|bruh?|bro|dude|umm+|uhh+|uh|um|hmm+)\b[,.!]*/gi, /\b(basically|literally|honestly|just like)\b,?/gi, /(^|[,.]\s*)(like|so|ok|okay|well|yeah),\s+/gi, /\bidk\b(?!,? (how|what|why|if|which|where|who|when))[,.]?/gi];
const OPENERS = /^((hey|hi|hello|yo|ok|okay|so|please|chat ?gpt|claude|gemini|ai|there)\b[\s,!.:]*|(can|could|would|will) (you|u) (please |pls )?|(i (want|need|would like|'d like)|i'd like) (you|u) to |(help me (to )?(?=(write|make|create|build|plan|find|fix|come up))))/i;

export function tidy(raw) {
  let t = ` ${String(raw).replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/\s*\n+\s*/g, '. ').replace(/\s+/g, ' ').trim()} `;
  for (const f of FILLER) t = t.replace(f, (m, a) => (typeof a === 'string' && /[,.]/.test(a) ? `${a} ` : ' '));
  t = t.replace(/\s+/g, ' ').trim();
  for (let i = 0; i < 4 && OPENERS.test(t); i++) t = t.replace(OPENERS, '').trim();
  if (t.split(' ').length > 5) t = t.replace(/([.,!]?)\s*\b(thank you( so much| very much)?|thanks( a lot| in advance)?|thx|ty|cheers)[.! ]*$/i, '$1').trim();
  t = t.replace(/(?<![\w'@#./-])([A-Za-z][\w]*)(?![\w'@/-]|\.\w)/g, (w) => {
    const k = w.toLowerCase();
    if (k === 'id' && !/^id$/.test(w)) return w;
    const full = Object.hasOwn(SHORT, k) ? SHORT[k] : Object.hasOwn(NAMES, k) && w === w.toLowerCase() ? NAMES[k] : w;
    return full;
  });
  t = t.replace(/\bi\b(?=')/g, 'I').replace(/\bits (?=(been|not|broken|too|so|very|really|a|an|the|my|for|in|on|like|still|always|never|getting|going)\b)/gi, (m) => (m[0] === 'I' ? "It's " : "it's "))
    .replace(/\b(a) (?=[aeiou])(?!(one|uni|use|usu|eur|once|uk|usb|url)\w*)/gi, '$1n ').replace(/\b(a)n (?=[bcdfgjklmnpqrstvwxyz][a-z])(?!(hour|honest|heir|honou?r))/g, '$1 ')
    .replace(/\b(write|send|draft|make|create|build|design|generate|need|want)( me)? (?=(e-?mail|message|letter|cover letter|caption|tweet|post|blog post|essay|article|story|poem|speech|script|website|app|logo|picture|video|game|plan|landing page|newsletter|report)\b(?!s))/gi, (m, a, b, c) => `${a}${b || ''} ${/^[aeiou]/i.test(c) ? 'an' : 'a'} `)
    .replace(/\s+([,.!?;:])/g, '$1').replace(/([,.!?])\1+/g, '$1').replace(/([,;])(?=[.!?])/g, '').replace(/^[\s,.;:!?]+/, '').trim();
  if (!t) return '';
  t = breathe(t).replace(/(^|[.!?]\s+)([a-z])/g, (m, a, b) => a + (/^[a-z][A-Z]/.test(t.slice(t.indexOf(b), t.indexOf(b) + 2)) ? b : b.toUpperCase()));
  if (!/[.!?"]$/.test(t)) t += /^(who|what|when|where|why|how|which|is|are|do|does|did|can|should|will)\b/i.test(t) && !/[.!?]\s/.test(t) ? '?' : '.';
  return t;
}

// People type without full stops. Add one where a new thought clearly starts.
const STARTS = /\s(?=(?:it's been|i'm|i have an? (?:\w+ )?(?:exam|test|interview|meeting|deadline)|he has (?:everything|no|a)|she has (?:everything|no|a)|make it|keep it|please(?!:| ?$))\b)/gi;
const GLUE = /(?:^|\s)(?:because|that|when|if|and|but|so|think|thinking|say|saying|says|what|how|where|why|while|since|as|than|or|who|which|know|like|mean|feel|sure|somehow|don't|doesn't|didn't|won't|can't|just|please|said|says|told|thinks|whether|do|does|did|any|me|i|mention|announcing|you|we|they|he|she|it|until|before|after|now|everything|anything|something|things|places|stuff|with|for|to|of|in|on|about|the|a|an|my|is|are|was|can|you|not)$/i;
function breathe(t) {
  let out = '', from = 0;
  for (const m of t.matchAll(STARTS)) {
    const piece = (out + t.slice(from, m.index)).split(/[.!?]\s/).at(-1);
    const last = piece.split(' ').at(-1);
    if (piece.split(' ').length < 4 || t.slice(m.index).trim().split(' ').length < 2 || GLUE.test(piece) || /[,.!?;:]$/.test(piece) || new RegExp(`^(?:${PEOPLE}|him|her|them)$`, 'i').test(last)) continue;
    out += `${t.slice(from, m.index)}${/^(who|what|when|where|why|how|is|are|do|does|did|can|should)\b/i.test(piece) ? '?' : '.'} `;
    from = m.index + 1;
  }
  return out + t.slice(from);
}

// "Write a blog post about morning routines." -> "Morning routines." The first line already says the rest.
const THING = 'caption|post|tweet|thread|script|reel|video|e-?mail|essay|article|blog|speech|story|newsletter|report|poem|toast|piece|bio|carousel|short';
function topic(t, kind) {
  if (kind.edit) {
    const m = /^[\w'-]+(?: up)? (?:my|this|the|an?|our) (?:[\w'-]+ ){1,3}about (.{6,})$/i.exec(t);
    return m ? cap(m[1]) : t;
  }
  if (['social', 'script', 'write'].includes(kind.id)) {
    const m = new RegExp(`^(?:\\S+\\s+){0,8}?(?:${THING})s?\\s+(?:(?:idea|post|video|script|caption)s?\\s+)?(?:for (?:a|an|my) [\\w -]{0,20}(?:reel|video|short)\\s+)?(?:about|on|${kind.id === 'write' ? '' : 'for|'}saying)\\s+(.{6,})$`, 'i').exec(t);
    if (m) return cap(m[1]);
  }
  const m = /^(?:make|build|create|write|draft|design|give|get|code|develop)\s+(?:me\s+|us\s+)?((?:an?|the|some|my)\s+.{6,})$/i.exec(t);
  return m ? cap(m[1]) : t;
}

// ---- What they already told us ----

const PEOPLE = 'boss|manager|landlord|clients?|customers?|teams?|teacher|professor|wife|husband|girlfriend|boyfriend|partner|kids?|children|son|daughter|beginners|investors?|recruiters?|friends?|best friend|mom|mum|dad|mother|father|parents|neighbou?rs?|students?|employees|followers|coworkers?|colleagues?|family|brother|sister|grandma|grandpa|patients|doctor|seniors|teenagers|readers|subscribers|bank|school|hr|roommate';
const NUM = { two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, twenty: 20 };

export function facts(text) {
  const t = text.toLowerCase();
  const f = {};
  let m = new RegExp(`\\b(?:for|to|tell|ask|remind|thank|email|text|convince|with|apologi[sz]e to|reply to|message)\\s+((?:my|our|the|a|an|his|her)\\s+(?:\\w+\\s+)?)?(${PEOPLE})\\b(?!['’]?s? (?:wedding|birthday|bday|party|funeral|graduation|house|car|website|site|app))`).exec(t)
    || /\bfor ((?:\w+ ){0,2}(?:owners|parents|beginners|developers|designers|founders|runners|gamers|freelancers|travell?ers|teachers|people who [\w ]{3,30}))\b/.exec(t);
  if (m) f.who = (m[2] ? `${(m[1] || '').replace(/\s+/g, ' ')}${m[2]}` : m[1]).trim();
  m = /\b(very formal|formal|professional|friendly|funny|casual|polite|firm|serious|warm|persuasive|confident|sarcastic|simple (?=words|language|english|terms)|romantic|angry|playful)\b/.exec(t) || /\b(?:keep|make) it (simple|short and simple|kind|light)\b/.exec(t);
  if (m && !/\b(serious|professional) (app|website|site|tool|page|logo|game|problem|issue)\b/.test(t)) f.tone = m[1].trim();
  m = /\b(\d[\d,]*)[\s-]*(words?|sentences?|lines?|paragraphs?|characters?|pages?|minutes?|mins?|seconds?|secs?|slides?|bullet points?)\b/.exec(t);
  if (m) f.length = `${m[1]} ${m[2].replace(/^mins?$/, 'minutes').replace(/^secs?$/, 'seconds')}`;
  m = /\b(\d{1,3}|two|three|four|five|six|seven|eight|nine|ten|twenty)\s+(?:\w+\s+){0,2}(ideas|tips|names|posts|options|examples|captions|tweets|titles|ways|recipes|questions|slogans|gifts)\b/.exec(t);
  if (m) f.count = NUM[m[1]] || Number(m[1]);
  m = /\b(instagram|insta|ig|tiktok|linkedin|facebook|fb|pinterest|threads|twitter|youtube)\b/.exec(t) || /\b(tweet|thread for x|on x|x post)\b/.exec(t);
  if (m) f.platform = { insta: 'Instagram', ig: 'Instagram', instagram: 'Instagram', tiktok: 'TikTok', linkedin: 'LinkedIn', facebook: 'Facebook', fb: 'Facebook', pinterest: 'Pinterest', threads: 'Threads', youtube: 'YouTube' }[m[1]] || 'X';
  m = /\b(python|javascript|typescript|react|next\.?js|vue|svelte|html(?: and css)?|css|php|wordpress|java|swift|kotlin|flutter|sql|node(?:\.?js)?|c\+\+|c#|rust|go lang|golang|ruby|django|flask|shopify|webflow)\b/.exec(t);
  if (m) f.stack = { python: 'Python', javascript: 'JavaScript', typescript: 'TypeScript', react: 'React', html: 'HTML', 'html and css': 'HTML and CSS', css: 'CSS', php: 'PHP', wordpress: 'WordPress', java: 'Java', sql: 'SQL', vue: 'Vue', svelte: 'Svelte', shopify: 'Shopify', webflow: 'Webflow', django: 'Django', flask: 'Flask' }[m[1]] || m[1];
  m = /([$€£₹]\s?\d[\d,.]*\s?k?\b|\b\d[\d,.]*\s?k?\s?(?:dollars|usd|euros|pounds|rupees|rs|inr|aed|bucks)\b)/.exec(t);
  if (m) f.budget = m[1].replace(/[.,]$/, '');
  else if (/\b(cheap|low budget|no money|on a budget|broke)\b/.test(t)) f.budget = 'as cheap as possible';
  m = /\b((?:\d+|a|one|two|three|four|five|six|seven|ten)[\s-](?:day|week|month|hour|year)s?)\b(?! (?:ago|old|late))/.exec(t);
  if (m && !/\b(been|for the last|since|late|ago)\b[^.]{0,12}$/.test(t.slice(0, m.index))) f.time = m[1].replace('-', ' ');
  else if (/\bthis weekend|a weekend|weekend\b/.test(t)) f.time = 'a weekend';
  m = /\b(google sheets?|excel)\b/.exec(t);
  if (m) f.sheet = /excel/.test(m[1]) ? 'Excel' : 'Google Sheets';
  if (/\b(eli5|like i'?m (5|five)|total beginner|never (done|used|tried)|new to|complete beginner|im a beginner|i'm a beginner)\b/.test(t)) f.learner = 'Total beginner';
  else if (/\b(exam|test tomorrow|finals|midterm)\b/.test(t)) f.learner = 'I have an exam';
  m = /\b(slow[- ]?mo(?:tion)?|time[- ]?lapse|fast[- ]paced)\b/.exec(t);
  if (m) f.pace = m[1];
  m = /\b(anime|claymation|stop motion|3d|pixel art|cartoon|realistic|photorealistic)\b/.exec(t);
  if (m) f.look = { anime: 'Anime', '3d': '3D animation', realistic: 'A real film', photorealistic: 'A real film' }[m[1]] || m[1];
  f.avoid = /\b(don'?t (?:use|make|include|mention|be|sound|add|break|change|touch)|avoid|without|not too|no more than)\b/.test(t);
  f.check = /\b(make sure|double.?check|check that)\b/.test(t);
  return f;
}

useWeights(WEIGHTS);
/** Scores from the plain keyword rules in kinds.js. They nudge the trained reader. */
export const ruleScores = (text) => { const t = text.toLowerCase(); return KINDS.filter((k) => !k.direct).map((k) => (k.need && !k.need.test(t) ? 0 : k.match.reduce((n, [re, w]) => n + (re.test(t) ? w : 0), 0))); };

// Moving or setting up servers is a job to plan. It isn't an idea list, and nothing is broken yet.
const OPS = /^(?:(?:please|help me|i (?:need|want|have) to|we (?:need|want|have) to|how (?:do|can|should) (?:i|we)|how to)\s+)*(?:migrate|move|deploy|set ?up|upgrade|configure|install|scale|back ?up)\b.*\b(?:postgres\w*|mysql|mongo\w*|redis|database|kubernetes|k8s|docker|nginx|terraform|aws|gcp|azure|heroku|linux|server|cluster|load balancer|ssl|dns)\b/i;
const BROKEN = /\b(error|broken|bug|crash\w*|fail(?:s|ed|ing)?|not working|(?:doesn|won|can)'?t)\b/i;

// AI video: a named video tool, or a plain ask for a moving picture. Scripts, questions and comparisons stay where they were.
const VIDEO = /\b(kling|higgsfield|veo ?\d?|seedance|hailuo|runway ?ml|grok imagine|text[- ]to[- ]video|image[- ]to[- ]video)\b|\b(sora|runway|pika|luma)\b.*\b(video|clip|prompt|animation)\b|\b(video|clip|prompt|animation)\b.*\b(sora|runway|pika|luma)\b|\b(ai|anime|animated|cinematic|3d)(?: \w+)? (video|clip|animation|movie|short film|fight scene)\b|^(?:please |can you |i (?:want|need) (?:to )?)?(?:make|create|generate)(?: me)? (?:an?|some)? ?(?:\w+ ){0,2}(?:video|clip|animation) (?:of|where|showing)\b|\banimate (?:this|my|the|an?|it)\b|\bbring (?:this|my|the) (?:\w+ )?(?:photo|picture|image|pic) to life\b/i;
const NOT_VIDEO = /\b(scripts?|captions?|ideas?|titles?|hashtags?|names?|tutorial|explain|learn|teach|compare|comparison|vs|versus|worth|pricing|alternatives?|post|tweet|thread|blog|article|essay|e-?mail|course|website|app|css|html|svg|div|react|figma|powerpoint|slides?|voice ?over|thumbnail|plan)\b|^(?:what|which|how|why|is|are|should|who|when|does|do|best)\b/i;

export function detect(text) {
  if (VIDEO.test(text) && !NOT_VIDEO.test(text)) return KINDS.find((k) => k.id === 'video');
  if (OPS.test(text) && !BROKEN.test(text)) return KINDS.find((k) => k.id === 'general');
  const { hits, ranked } = read(text, ruleScores(text));
  // Nothing it recognises, or no idea: use the general kind instead of guessing.
  const best = hits < 1 || ranked[0].p < 0.16 ? 'general' : ranked[0].id;
  return KINDS.find((k) => k.id === best);
}

// ---- Writing the prompt ----

const run = (x, ...args) => (typeof x === 'function' ? x(...args) : x);
const sentence = (s) => { const t = cap(String(s).trim()); return /[.!?]$/.test(t) ? t : `${t}.`; };

/**
 * raw       what the person typed
 * kind      force a kind by id, or leave out to detect it
 * answers   { askId: value } from the "Yes, and..." questions
 * refine    { short, more, simple, options, ask } switches
 * example   something they like, to copy the style of
 * rewritten a cleaner version of their words (from the browser's own AI), if there is one
 */
export function improve({ raw, kind: kindId, answers = {}, refine = {}, example = '', rewritten = '' }) {
  const words = (String(raw).match(/[\p{L}\p{N}']+/gu) || []).length;
  const clean = tidy(raw);
  const base = KINDS.find((k) => k.id === kindId) || detect(rewritten || raw);
  const kind = { ...base, ...VARIANTS[base.id]?.find((v) => v.match.test(`${clean} ${rewritten}`)), match: base.match };
  const found = facts(`${clean}`);
  let about = rewritten.trim() || topic(clean, kind);
  // "Rewrite my post about" says nothing the first line doesn't already say.
  if (kind.edit && /^[\w'-]+(?: up)? (?:my|this|the|it|that|an?|our)\b(?: [\w'-]+){0,2}(?: (?:about|on|for|to))?[.?!]?$/i.test(about)) about = '';
  // Some kinds have no use for a part. Nobody needs a tone for a bug fix.
  const partIds = (kind.parts || ORDER).filter((p) => !['tone', 'audience'].includes(p) || kind.asks.some((k) => k.part === p) || (p === 'tone' && example.trim()));

  const given = {};
  for (const a of kind.asks) {
    const fromText = a.id === 'who' || a.id === 'tone' ? found[a.id] : found[a.fact];
    if (answers[a.id]) given[a.id] = { value: answers[a.id], from: 'answer' };
    else if (fromText) given[a.id] = { value: String(fromText), from: 'text' };
  }
  const value = Object.fromEntries(Object.entries(given).map(([k, v]) => [k, v.value]));
  const f = { ...found, platform: value.platform || found.platform };

  const lines = Object.fromEntries(ORDER.map((p) => [p, []]));
  lines.goal.push(run(kind.lead, clean, f, value));
  if ((!kind.paragraph || kind.about) && about) lines.context.push(about);
  for (const a of kind.asks) {
    const g = given[a.id];
    if (!g || a.silent) continue;
    // Already said in their own words: don't say it twice, just count it.
    if (g.from === 'text' && a.part !== 'audience' && a.part !== 'tone' && a.part !== 'format') continue;
    const said = a.say ? a.say(g.value) : sentence(a.id === 'who' ? lower(g.value) : g.value);
    lines[a.part].push(said);
  }
  const extra = run(kind.context, clean, f);
  if (extra) lines.context.push(extra);
  lines.format.push(...run(kind.format, clean, f).filter(Boolean));
  if (lines.format.some((l) => /^(Length|It has to fit)/.test(l))) lines.format = lines.format.filter((l) => !/^Under \d+ words/.test(l));
  else if (found.length && ['email', 'social', 'write', 'script', 'summary'].includes(base.id)) lines.format = [`Length: ${found.length}.`, ...lines.format.filter((l) => !/^(Under|Short enough)/.test(l))];
  lines.rules.push(...run(kind.rules, clean, f));
  if (kind.check) lines.check.push(kind.check);

  if (refine.more) lines.rules.push(...kind.more);
  if (refine.simple) lines.rules.push('Use simple words that a 12-year-old would understand.');
  if (refine.options && !kind.paragraph) lines.format.push('Give me 2 versions that are clearly different, and say which one you would pick.');
  if (example.trim() && !kind.paragraph) lines.tone.push(`Match the style of this example, but don't copy its words:\n"""\n${example.trim()}\n"""`);

  const open = kind.asks.filter((a) => !given[a.id]);
  const askLine = kind.paragraph ? '' : refine.ask
    ? 'Before you start, ask me up to 3 short questions, one at a time, about anything that would change your answer. Then do it.'
    : open.length > 1 && !refine.short ? 'If something important is missing, ask me first. Don\'t guess.' : '';

  const sections = ORDER.filter((p) => lines[p].length).map((p) => {
    const ask = kind.asks.find((a) => a.part === p && a.label !== undefined && given[a.id]);
    const list = (p === 'format' || p === 'rules') && lines[p].length > 1;
    return { part: p, label: p === 'goal' || kind.paragraph ? '' : ask ? ask.label : LABEL[p], list, lines: lines[p] };
  });
  if (askLine) sections.splice(refine.ask ? 1 : sections.length, 0, { part: 'check', label: '', list: false, lines: [askLine], tail: true });

  // Which parts the original had, and which the new one has.
  const before = partIds.filter((p) => ({ goal: words >= 2, context: words >= 14, audience: !!(found.who || found.learner), tone: !!found.tone, format: !!(found.length || found.count || found.platform), rules: found.avoid, check: found.check })[p]);
  const final = refine.short ? shorten(sections, kind) : sections;
  const strong = { context: words >= 14 || kind.asks.some((a) => a.part === 'context' && given[a.id]) };
  const after = partIds.filter((p) => lines[p].length && final.some((s) => s.part === p && !s.tail) && (p !== 'context' || strong.context));

  return { kind, clean, found, given, open, sections: final, parts: partIds, before, after, words };
}

function shorten(sections, kind) {
  if (kind.paragraph) return sections;
  return sections.filter((s) => s.part !== 'check' && !s.tail).map((s) => ({ ...s, list: false, short: true, lines: s.list ? s.lines.slice(0, 2) : s.lines }));
}

export function toText(sections) {
  const para = sections.every((s) => !s.label) || sections.some((s) => s.short);
  if (para) {
    return sections.map((s) => (s.label && !/^(goal|format|rules)$/.test(s.part) && s.part !== 'context' ? `${s.label}: ${lower(s.lines[0])}${/[.!?"]$/.test(lower(s.lines[0])) ? '' : '.'}${s.lines.slice(1).map((l) => ` ${l}`).join('')}` : s.lines.join(' '))).join(' ');
  }
  return sections.map((s) => (s.list ? `${s.label}:\n${s.lines.map((l) => `- ${l}`).join('\n')}` : `${s.label ? `${s.label}: ` : ''}${s.lines.join(' ')}`)).join('\n\n');
}

export const improveText = (input) => { const r = improve(input); return { ...r, text: toText(r.sections) }; };
