// Uses the page the way a visitor would. Run a local server first: python3 -m http.server 4600
const { chromium } = require(process.env.PLAYWRIGHT || 'playwright');
const URL_ = process.env.SITE || 'http://localhost:4600/';
const bad = []; const ok = (name, pass, extra = '') => { console.log(pass ? 'ok  ' : 'FAIL', name, pass ? '' : extra); if (!pass) bad.push(name); };
(async () => {
  const b = await chromium.launch();
  const c = await b.newContext({ viewport: { width: 1280, height: 800 }, permissions: ['clipboard-read', 'clipboard-write'], acceptDownloads: true });
  const p = await c.newPage(); const errs = [], out = [];
  p.on('console', (m) => m.type() === 'error' && errs.push(m.text())); p.on('pageerror', (e) => errs.push(e.message));
  p.on('request', (r) => { if (!r.url().startsWith(new URL(URL_).origin) && !/^(data|blob):/.test(r.url())) out.push(r.url()); });
  const prompt = () => p.evaluate(() => [...document.querySelectorAll('#prompt .part')].map((x) => x.innerText).join('\n'));
  await p.goto(URL_); await p.waitForTimeout(1500);
  await p.click('#say'); ok('clicking the pad clears the demo', (await p.inputValue('#say')) === '');
  await p.waitForTimeout(2500); ok('the demo stays stopped', (await p.inputValue('#say')) === '' && await p.isVisible('.empty'));
  ok('copy is off when empty', await p.isDisabled('#copy'));
  await p.keyboard.type('write email to my boss asking for friday off', { delay: 4 }); await p.waitForTimeout(300);
  ok('finds the kind', (await p.inputValue('#kind')) === 'email');
  ok('knows who it is for', (await prompt()).includes('My boss'));
  ok('does not ask who again', !(await p.innerText('#ask')).includes('reading'));
  await p.click('#chips button >> text=They say yes'); ok('an answer lands in the prompt', (await prompt()).includes('they say yes'));
  ok('next question shows', (await p.innerText('#ask')).includes('sound'));
  await p.fill('#ownText', 'warm but quick'); await p.keyboard.press('Enter'); ok('own answer lands', (await prompt()).includes('Warm but quick.'));
  ok('questions finish', !(await p.isVisible('#yesand')));
  await p.click('#answered button >> text=warm but quick'); ok('an answer can be removed', !(await prompt()).includes('Warm but quick') && await p.isVisible('#yesand'));
  await p.click('#skip'); ok('skip works', !(await p.isVisible('#yesand')));
  await p.click('#caps button.missing >> nth=0'); ok('a missing part asks its question', await p.isVisible('#yesand'));
  for (const [name, want] of [['Simpler words', '12-year-old'], ['Give me 2 versions', '2 versions'], ['Ask me questions first', 'ask me up to 3'], ['More detail', 'everyday words']]) { await p.click(`#refine button >> text=${name}`); ok(`refine: ${name}`, (await prompt()).includes(want)); }
  const long = (await prompt()).length; await p.click('#refine button >> text=Shorter'); ok('refine: Shorter', (await prompt()).length < long * .75 && (await p.getAttribute('#refine button >> text=More detail', 'aria-pressed')) === 'false');
  await p.click('#refine button >> text=Copy a style'); await p.fill('#exampleText', 'Hey boss! Quick one.'); ok('style example lands', (await prompt()).includes('Quick one.'));
  await p.click('#copy'); const clip = await p.evaluate(() => navigator.clipboard.readText()); ok('copy matches', clip.startsWith('Write an email') && clip.includes('Quick one.'), clip);
  await p.click('.whybtn >> nth=0'); ok('why opens', await p.isVisible('.why'));
  await p.reload(); await p.waitForTimeout(400); ok('draft survives a reload', (await p.inputValue('#say')).includes('friday off') && (await prompt()).includes('Quick one.'));
  const [dl] = await Promise.all([p.waitForEvent('download'), p.click('#picture')]); await dl.saveAs('/tmp/card.png'); ok('picture saves', true);
  await p.evaluate(() => { window.__o = []; window.open = (u) => { window.__o.push(u); return null; }; });
  for (const a of ['chatgpt', 'claude', 'gemini', 'grok', 'perplexity']) await p.click(`[data-ai=${a}]`);
  const opened = await p.evaluate(() => window.__o); ok('opens all five apps', opened.length === 5 && opened.filter((u) => u.includes('Write%20an%20email')).length === 4, opened.map((u) => u.slice(0, 60)).join(' '));
  await p.selectOption('#kind', 'social'); ok('kind can be changed', (await prompt()).startsWith('Write a social media post'));
  await p.click('#clear'); ok('clear empties it', (await p.inputValue('#say')) === '');
  await p.fill('#say', '<img src=x onerror=alert(1)> "quotes" & stuff\nsecond line'); await p.waitForTimeout(250); ok('code in the text stays text', (await p.$$('#prompt img')).length === 0 && (await prompt()).includes('<img'));
  await p.fill('#say', 'word '.repeat(800)); await p.waitForTimeout(250); ok('very long text holds', await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await p.fill('#say', 'x'.repeat(600)); await p.waitForTimeout(250); ok('one endless word holds', await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  for (const t of ['Bakery caption', 'Broken button', 'Black holes', 'Cat on a bike', 'Quit my job']) { await p.click(`#tries button >> text=${t}`); let n = 0; while (await p.isVisible('#yesand') && n++ < 8) await p.click('#chips button >> nth=0'); ok(`example: ${t}, all ${n} questions`, n > 1 && await p.evaluate(() => document.querySelectorAll('#caps .missing').length) === 0, await p.innerText('#score')); }
  for (const t of ['A caption', 'Learning something', 'A trip']) { await p.click(`#tabs button >> text=${t}`); ok(`tab: ${t}`, (await p.innerText('#show')).includes('What the AI says to this')); }
  await p.click('#show .solid'); await p.waitForTimeout(700); ok('try this one loads it', (await p.inputValue('#say')).includes('japan') && await p.evaluate(() => scrollY < 200));
  ok('nothing is sent anywhere', out.length === 0, out.join(' ')); ok('no errors', errs.length === 0, errs.join(' | '));
  // Chrome's built-in AI, with a stand-in
  const c2 = await b.newContext({ viewport: { width: 390, height: 844 } }); const q = await c2.newPage();
  await q.addInitScript(() => { Object.defineProperty(self, 'LanguageModel', { configurable: true, value: { availability: async () => 'available', create: async () => ({ prompt: async () => 'I need a note that tells my neighbour to turn the music down.', destroy() {} }) } }); });
  await q.goto(URL_); await q.fill('#say', 'neighbor music loud note pls'); await q.waitForTimeout(250); await q.click('#local'); await q.waitForTimeout(300);
  ok('built-in AI rewrite lands', (await q.innerText('#prompt')).includes('turn the music down'));
  await q.click('#jump'); await q.waitForTimeout(800); ok('phone: See my prompt scrolls', await q.evaluate(() => Math.abs(document.getElementById('sheet').getBoundingClientRect().top) < 40)); await q.screenshot({ path: '/tmp/s-phone2.png' });
  ok('phone: copy is in reach', await q.evaluate(() => document.getElementById('copy').getBoundingClientRect().bottom <= innerHeight));
  await b.close(); console.log(bad.length ? `${bad.length} FAILED` : 'ALL PASS'); process.exit(bad.length ? 1 : 0);
})();
