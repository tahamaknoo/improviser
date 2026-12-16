// Works out what kind of request someone typed. It's a tiny model trained on example requests,
// with its weights in weights.js. It runs in the browser and takes well under a millisecond.

const SAME = { u: 'you', ur: 'your', pls: 'please', plz: 'please', bc: 'because', cuz: 'because', insta: 'instagram', ig: 'instagram', fb: 'facebook', yt: 'youtube', bday: 'birthday', msg: 'message', pic: 'picture', pics: 'picture', photo: 'picture', photos: 'picture', vid: 'video', vids: 'video', resume: 'cv', mum: 'mom', mam: 'mom', tmrw: 'tomorrow', wanna: 'want', gonna: 'going', dont: "don't", doesnt: "doesn't", cant: "can't", wont: "won't", isnt: "isn't", didnt: "didn't", whats: "what's", im: "i'm", ive: "i've", r: 'are', ppl: 'people' };

// Word families, so "lisbon" helps with "porto" and "sofa" helps with "wardrobe".
const FAMILY = {
  person: 'boss manager landlord client clients customer customers teacher professor wife husband girlfriend boyfriend partner son daughter kids kid child children friend friends mom dad mother father parents brother sister neighbour neighbor neighbours colleague coworker team staff supplier tenant tenants nurse doctor nan grandma grandad grandpa uncle aunt cousin niece nephew recruiter hr agent plumber builder driver guest guests boyfriends parent volunteers members patients',
  place: 'paris london rome italy spain lisbon portugal japan tokyo kyoto dubai bali india goa delhi mumbai kerala brazil rio mexico greece athens turkey istanbul egypt cairo morocco marrakech thailand bangkok vietnam singapore malaysia scotland edinburgh ireland dublin wales cornwall york manchester berlin germany amsterdam prague vienna barcelona madrid france nice norway iceland sweden denmark canada toronto vancouver york chicago boston miami florida california texas hawaii vegas nigeria lagos kenya ghana philippines manila cebu australia sydney zealand sri lanka nepal jordan croatia malta cyprus poland krakow',
  food: 'chicken rice pasta eggs egg bread cake cakes pizza beef fish lamb pork beans lentils potatoes potato cheese milk butter flour sugar spinach onion onions tomato tomatoes soup curry salad coffee tea chocolate cookies biscuits sandwich burger noodles sourdough croissants fruit apples bananas veg vegetables vegan vegetarian halal leftovers fridge freezer oven jollof tacos',
  code: 'python javascript typescript react node html css php java sql postgres mysql api json git github docker server localhost deploy npm webpack django flask laravel wordpress shopify css component function array null undefined endpoint database query backend frontend regex bash terminal aws firebase supabase nextjs vue swift kotlin flutter unity roblox scratch arduino raspberry',
  gadget: 'laptop phone iphone samsung android tv camera headphones earbuds tablet ipad monitor keyboard mouse printer router vacuum dishwasher fryer fridge kettle mattress car bike ebike scooter pram stroller buggy drone watch kindle console xbox playstation ps5 switch blender microwave heater boiler drill',
  home: 'carpet sofa couch wall walls floor tile tiles sink toilet shower bath bathroom kitchen window windows door drain pipe tap oven hob garden lawn grass fence roof ceiling radiator mould mold damp stain stains smell ants mice wasps moths paint grout curtain shirt jeans',
  animal: 'dog puppy cat kitten rabbit hamster fish parrot horse dragon fox owl bear lion tiger wolf panda penguin dinosaur unicorn bird butterfly turtle elephant',
  month: 'january february march april may june july august september october november december monday tuesday wednesday thursday friday saturday sunday weekend tomorrow tonight week weeks month months days',
  school: 'exam exams homework essay gcse sat teacher class grade year school uni university college lecture coursework dissertation thesis revision chapter textbook quiz maths math physics chemistry biology history geography',
  work: 'shift shifts salary payroll invoice invoices overtime holiday meeting meetings contract deadline promotion redundancy notice role experience skills hired career employer vacancy recruiter warehouse',
  art: 'realistic cartoon watercolour watercolor sketch minimalist neon pastel vintage anime pixel background colours colors silhouette line drawing illustration sunset forest wearing holding sitting riding style cute logo tattoo poster',
  body: 'run running gym workout weight muscle squat squats yoga stretch stretches marathon 5k 10k steps knee back fit abs swim cycling protein calories',
  topic: 'photosynthesis gravity inflation mortgage interest evolution volcano volcanoes atoms electricity blockchain bitcoin democracy algebra fractions calculus grammar quantum relativity tides tectonic vaccines war revolution philosophy economics tax dna',
  feel: 'sorry thanks thank angry polite firm nicely rude upset disappointed grateful congratulations apologise apologize apology excuse refund complaint complain overdue reminder cancel reschedule sick late',
  post: 'caption captions hashtag hashtags instagram tiktok linkedin facebook twitter threads tweet followers bio reel reels post posts story stories viral engagement comment comments youtube thumbnail',
  table: 'excel sheet sheets spreadsheet column columns row rows cell cells formula sum sumif vlookup pivot csv tracker duplicates dropdown totals average timesheet inventory stock budget',
};
const KIN = new Map(Object.entries(FAMILY).flatMap(([name, words]) => words.split(' ').map((w) => [w, name])));

export function features(text) {
  const t = String(text).toLowerCase().replace(/[‘’]/g, "'").replace(/https?:\S+/g, ' url ').replace(/[$€£₹]\s?\d[\d.,]*k?/g, ' #money ').replace(/\d+([.,:]\d+)*\s?%/g, ' #percent ').replace(/\b\d+([.,:]\d+)*\b/g, ' #n ');
  const w = (t.match(/#?[\p{L}\p{N}']+|[?:"]/gu) || []).slice(0, 220).map((x) => (Object.hasOwn(SAME, x) ? SAME[x] : x));
  const out = new Set(['bias']);
  const kin = w.map((x) => KIN.get(x) || KIN.get(x.replace(/s$/, '')));
  kin.forEach((k, i) => { if (!k) return; out.add(`@${k}`); out.add(`${i ? w[i - 1] : '^'} @${k}`); if (i === 0) out.add(`1:@${k}`); if (w[i + 1]) out.add(`@${k} ${w[i + 1]}`); });
  w.forEach((x, i) => {
    out.add(x);
    if (x.length > 5) out.add(`${x.slice(0, 5)}~`);
    if (x.length > 4) out.add(`~${x.slice(-3)}`);
    out.add(`${i ? w[i - 1] : '^'} ${x}`);
    if (i > 1) out.add(`${w[i - 2]} _ ${x}`);
  });
  if (w[0]) { out.add(`1:${w[0]}`); out.add(`$:${w.at(-1)}`); if (w[1]) out.add(`2:${w[0]} ${w[1]}`); }
  out.add(w.length < 5 ? 'len:s' : w.length < 14 ? 'len:m' : w.length < 35 ? 'len:l' : 'len:x');
  return [...out];
}

let W = null;
// weights.js holds one letter per kind for each word piece: a-z and A-Z are steps below and above zero.
const STEPS = 'zyxwvutsrqponmlkjihgfedcba0ABCDEFGHIJKLMNOPQRSTUVWXYZ';
export function useWeights({ kinds, bias, rules, scale, words, rows }) {
  const n = kinds.length, map = new Map();
  words.split('\t').forEach((w, i) => map.set(w, Float32Array.from({ length: n }, (_, k) => (STEPS.indexOf(rows[i * n + k]) - 26) * scale)));
  W = { kinds, bias, rules, map };
}

/** Returns [{ id, p }] for every kind, most likely first. */
export function read(text, rules = []) {
  const f = features(text), score = [...W.bias];
  rules.forEach((v, j) => { if (v) for (let k = 0; k < score.length; k++) score[k] += Math.min(v, 8) * W.rules[j][k]; });
  let hits = 0;
  for (const x of f) { const row = W.map.get(x); if (!row) continue; hits++; for (let k = 0; k < row.length; k++) score[k] += row[k]; }
  const top = Math.max(...score), e = score.map((s) => Math.exp(s - top)), sum = e.reduce((a, b) => a + b, 0);
  return { hits, ranked: W.kinds.map((id, k) => ({ id, p: e[k] / sum })).sort((a, b) => b.p - a.p) };
}
