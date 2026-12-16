// Uses the page the way a visitor would. Run a local server first: python3 -m http.server 4600
const { chromium } = require(process.env.PLAYWRIGHT || 'playwright');
const URL_ = process.env.SITE || 'http://localhost:4600/';
const bad = []; const ok = (name, pass, extra = '') => { console.log(pass ? 'ok  ' : 'FAIL', name, pass ? '' : extra); if (!pass) bad.push(name); };
const LANDLORD = 'tell my landlord the heater is broken again its been 2 weeks im freezing';
(async () => {
  const b = await chromium.launch(); const errs = [], out = [], visits = [];
  const open = async (opts = {}, init) => {
    const c = await b.newContext({ viewport: { width: 1280, height: 720 }, permissions: ['clipboard-read', 'clipboard-write'], acceptDownloads: true, ...opts });
    const p = await c.newPage(); if (init) await p.addInitScript(init);
    p.on('console', (m) => m.type() === 'error' && errs.push(m.text())); p.on('pageerror', (e) => errs.push(e.message));
    // The visit counter is the only thing allowed out, and it must never carry anyone's words.
    await c.route(/^https:\/\/(static\.)?cloudflareinsights\.com\//, (x) => { visits.push(x.request().url() + (x.request().postData() || '')); return x.fulfill({ contentType: 'text/javascript', body: '' }); });
    p.on('request', (r) => { if (/^https:\/\/(static\.)?cloudflareinsights\.com\//.test(r.url())) return; if (!r.url().startsWith(new URL(URL_).origin) && !/^(data|blob):/.test(r.url())) out.push(r.url()); });
    await p.goto(URL_); await p.waitForTimeout(400); return p;
  };
  const phone = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true };
  const clip = (p) => p.evaluate(() => navigator.clipboard.readText());
  const inView = (p, q) => p.evaluate((s) => { const r = document.querySelector(s).getBoundingClientRect(); return r.height > 0 && r.top >= 0 && r.bottom <= innerHeight + 1; }, q);
  const prompt = (p) => p.innerText('#prompt');
  const on = (p) => p.evaluate(() => document.querySelector('.type[aria-pressed=true]')?.dataset.kind || '');

  // ---- Computer ----
  let p = await open();
  await p.waitForTimeout(1500); ok('page starts empty and stays empty', (await p.inputValue('#say')) === '' && await p.isVisible('#empty') && !(await p.isVisible('#copy')));
  await p.keyboard.type(LANDLORD, { delay: 2 }); await p.waitForTimeout(500);
  ok('can type without clicking first', (await p.inputValue('#say')) === LANDLORD);
  ok('works out the type and shows it', (await on(p)) === 'email' && (await p.innerText('#pick')).includes('We picked Email'));
  ok('copy is in view', await inView(p, '#copy'));
  await p.click('#copy'); ok('one click copies it', (await clip(p)).startsWith('Write an email') && (await p.innerText('#copy')).includes('Copied'));
  const screen = (t) => t.replace(/[\s•-]+/g, ' ').trim(); ok('what you see is what you copy', screen(await prompt(p)) === screen(await clip(p)), await prompt(p));
  ok('next step shows', await p.isVisible('#then') && (await p.innerText('#how')).includes('+ V'));
  ok('asks how it should sound first', (await p.innerText('#ask')).includes('sound'));
  await p.click('#chips button >> text=Polite but firm'); ok('an answer lands in the prompt', (await prompt(p)).includes('Polite but firm.'));
  ok('says to copy again after a change', await p.isVisible('#again') && (await p.innerText('#copy')).includes('Copy prompt'));
  ok('next question shows', (await p.innerText('#ask')).includes('after reading'));
  await p.click('#mine'); await p.fill('#ownText', 'send a plumber'); await p.keyboard.press('Enter'); ok('own answer lands', (await prompt(p)).includes('I want them to send a plumber.'));
  ok('questions finish', (await p.innerText('#ask')).includes('ready to copy'));
  await p.click('#answered button >> text=send a plumber'); ok('an answer can be removed', !(await prompt(p)).includes('plumber') && (await p.innerText('#ask')).includes('after reading'));
  await p.click('#skip'); ok('skip works', (await p.innerText('#ask')).includes('ready to copy'));
  await p.click('#more summary');
  for (const [name, want] of [['Simpler words', '12-year-old'], ['Give me 2 versions', '2 versions'], ['Ask me questions first', 'ask me up to 3'], ['More detail', 'everyday words']]) {
    await p.click(`[data-r] >> text=${name}`); ok(`change: ${name}`, (await prompt(p)).includes(want));
  }
  const long = (await prompt(p)).length; await p.click('[data-r=short]'); ok('change: Shorter', (await prompt(p)).length < long * .75 && (await p.getAttribute('[data-r=more]', 'aria-pressed')) === 'false');
  await p.click('[data-r=example]'); await p.fill('#exampleText', 'Hey boss! Quick one.'); ok('style example lands', (await prompt(p)).includes('Quick one.'));
  ok('why this works shows', (await p.innerText('#whyList')).includes('Vague asks'));
  await p.click('#picture'); await p.waitForTimeout(700); ok('share shows the picture', await p.evaluate(() => document.getElementById('share').open && document.getElementById('shareImg').naturalWidth === 1600));
  const [dl] = await Promise.all([p.waitForEvent('download'), p.click('#shareSave')]); await dl.saveAs('/tmp/card.png'); ok('picture saves', true);
  await p.evaluate(() => { window.__x = ''; window.open = (u) => { window.__x = u; return null; }; }); await p.click('#shareX'); await p.waitForTimeout(400); const post = new URL(await p.evaluate(() => window.__x)); ok('post on X is filled in', post.host === 'x.com' && post.searchParams.get('text').includes('tell my landlord') && post.searchParams.get('url').includes('improviser') && (await p.innerText('#shareHow')).includes('copied'), post.href);
  await p.keyboard.press('Escape'); ok('share closes', !(await p.evaluate(() => document.getElementById('share').open)));
  await p.reload(); await p.waitForTimeout(400); ok('draft survives a reload', (await p.inputValue('#say')) === LANDLORD && (await prompt(p)).includes('Quick one.'));
  await p.click('#copy'); await p.evaluate(() => { window.__t = 0; window.open = () => { window.__t++; return null; }; }); await p.click('[data-ai=chatgpt]'); ok("a double tap on Copy doesn't open an app", (await p.evaluate(() => window.__t)) === 0); await p.waitForTimeout(700); await p.evaluate(() => { window.__o = []; window.open = (u) => { window.__o.push(u); return null; }; });
  for (const a of ['chatgpt', 'claude', 'gemini', 'grok']) await p.click(`[data-ai=${a}]`);
  const opened = await p.evaluate(() => window.__o); ok('opens all four apps', opened.length === 4 && opened.filter((u) => u.includes('Write%20an%20email')).length === 3, opened.join(' '));
  await p.click('[data-kind=social]'); ok('type can be changed', (await prompt(p)).startsWith('Write a social media post'));
  await p.click('#clear'); ok('clear empties it', (await p.inputValue('#say')) === '' && (await on(p)) === '' && await p.isVisible('#empty'));
  await p.click('#undo'); ok('undo brings it back', (await p.inputValue('#say')) === LANDLORD && await p.isVisible('#copy')); await p.click('#clear');
  await p.click('#use'); ok('an example is one click away', (await p.inputValue('#say')).length > 10 && await p.isVisible('#copy')); await p.click('#clear');
  await p.click('[data-kind=image]'); await p.keyboard.type(LANDLORD); await p.waitForTimeout(400); ok('wrong type gets a way out', await p.isVisible('#switch')); await p.click('#switch'); ok('switch fixes it', (await on(p)) === 'email' && !(await p.isVisible('#switch')) && (await prompt(p)).startsWith('Write an email'));
  await p.fill('#say', '<img src=x onerror=alert(1)> "quotes" & stuff\nsecond line'); await p.waitForTimeout(300); ok('code in the text stays text', (await p.$$('#prompt img')).length === 0 && (await prompt(p)).includes('<img'));
  for (const [n, t] of [['very long text', 'word '.repeat(2300)], ['one endless word', 'x'.repeat(900)]]) { await p.fill('#say', t); await p.waitForTimeout(300); ok(`${n} holds`, await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth) && await inView(p, '#copy')); }
  await p.click('#clear');
  for (const id of await p.$$eval('.type', (x) => x.map((y) => y.dataset.kind))) {
    await p.click(`[data-kind=${id}]`); await p.click('#use'); let n = 0; while (await p.isVisible('#skip') && n++ < 8) await p.click('#chips button >> nth=0');
    await p.waitForTimeout(80); ok(`type: ${id}`, (await on(p)) === id && (await p.innerText('#ask')).includes('ready to copy') && !(await p.isVisible('#switch')), await p.innerText('#pick'));
    await p.evaluate(() => scrollTo(0, 0)); await p.click('#clear');
  }
  await p.keyboard.type('speech for my dads birthday'); await p.keyboard.press('Control+Enter'); await p.waitForTimeout(200); ok('Ctrl and Enter copies', (await clip(p)).startsWith('Write a speech'));
  await p.click('#paste'); await p.waitForTimeout(200); ok('pasting the prompt back gets a hint', (await p.innerText('#toast')).includes('just copied'));
  await p.click('#clear'); await p.evaluate(() => navigator.clipboard.writeText('plan my sons birthday party this weekend')); await p.click('#paste'); await p.waitForTimeout(300); ok('Paste button works', (await on(p)) === 'plan' && (await prompt(p)).includes('birthday party'));
  for (const t of ['A caption', 'Learning something', 'A trip']) { await p.click(`#tabs button >> text=${t}`); ok(`example: ${t}`, (await p.innerText('#show')).includes('What the AI says to this')); }
  await p.click('#show .solid'); await p.waitForTimeout(900); ok('try this one loads it', (await p.inputValue('#say')).includes('japan') && await inView(p, '#copy') && await p.evaluate(() => scrollY < 200));
  // Keyboard only
  p = await open(); await p.focus('.type'); await p.keyboard.press('ArrowRight'); await p.keyboard.press('ArrowRight'); await p.keyboard.press('Enter'); ok('arrow keys move along the row', (await on(p)) === 'image' && await p.evaluate(() => document.activeElement.dataset.kind === 'image'));
  await p.keyboard.press('Tab'); ok('tab goes from the row to the pad', await p.evaluate(() => document.activeElement.id === 'say'));
  for (const [w, h] of [[1568, 726], [1366, 768], [1366, 625], [1024, 640], [900, 700]]) { p = await open({ viewport: { width: w, height: h } }); await p.keyboard.type(LANDLORD); await p.waitForTimeout(400); ok(`${w}x${h}: copy in view, before and after`, await inView(p, '#copy') && (await p.click('#copy'), await p.waitForTimeout(300), await inView(p, '#copy')) && await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth)); }

  // ---- Phone ----
  p = await open(phone); const cdp = await p.context().newCDPSession(p); const at = () => p.evaluate(() => { const r = document.querySelector('[data-kind=sheet]').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, seen: r.left > 0 && r.right < innerWidth }; });
  await p.waitForTimeout(1800); await p.fill('#say', 'insta caption for croissants'); await p.waitForTimeout(700); let spot = await at();
  for (let i = 0; i < 9 && !spot.seen; i++) { let x = 320; await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y: spot.y }] }); for (let k = 0; k < 10; k++) { x -= 24; await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y: spot.y }] }); await p.waitForTimeout(16); } await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await p.waitForTimeout(600); spot = await at(); }
  await p.touchscreen.tap(spot.x, spot.y); await p.waitForTimeout(700); ok('phone: swipe along the row and tap the one you see', spot.seen && (await on(p)) === 'sheet', `${JSON.stringify(spot)} ${await on(p)}`);
  for (const [w, h] of [[320, 568], [360, 640], [390, 844], [768, 1024]]) {
    p = await open({ ...phone, viewport: { width: w, height: h } });
    ok(`${w}px: a cut-off type shows there are more`, await p.evaluate(() => [...document.querySelectorAll('.type')].some((x) => { const r = x.getBoundingClientRect(); return r.left < innerWidth - 12 && r.right > innerWidth + 12; })));
    await p.tap('[data-kind=social]'); await p.tap('#use'); await p.waitForTimeout(500); ok(`${w}px: copy in view, no sideways scroll`, await inView(p, '#copy') && await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    const small = await p.evaluate(() => [...document.querySelectorAll('#editor button, #editor input, #editor summary')].filter((x) => x.offsetParent && (x.getBoundingClientRect().height < 43.5)).map((x) => x.textContent)); ok(`${w}px: buttons are big enough`, !small.length, small.join(', '));
  }
  p = await open(phone); await p.tap('#say'); await p.keyboard.type(LANDLORD); await p.waitForTimeout(500); await p.keyboard.press('Enter'); await p.waitForTimeout(900);
  ok('phone: Done shows the prompt', await p.evaluate(() => Math.abs(document.getElementById('sheet').getBoundingClientRect().top) < 12 && document.activeElement.id !== 'say'));
  await p.tap('#copy'); await p.waitForTimeout(300); ok('phone: copies', (await clip(p)).startsWith('Write an email') && (await p.innerText('#how')).includes('tap Paste'));
  // iPhone: the keyboard covers the page instead of shrinking it
  p = await open(phone); await p.tap('#say'); await p.keyboard.type(LANDLORD); await p.evaluate(() => { Object.defineProperty(visualViewport, 'height', { configurable: true, get: () => 450 }); visualViewport.dispatchEvent(new Event('resize')); }); await p.waitForTimeout(300);
  ok('iPhone: copy sits above the keyboard', await p.evaluate(() => { const r = document.getElementById('copy').getBoundingClientRect(); return r.bottom <= 450 - visualViewport.offsetTop * 0 + 1 && r.top > 200; }) && await p.isVisible('#see'));
  // Speaking, with a stand-in that repeats itself the way some phones do
  p = await open(phone, () => { window.SpeechRecognition = window.webkitSpeechRecognition = class { start() { const r = (...t) => ({ results: t.map((x) => [{ transcript: x }]) }); setTimeout(() => { this.onresult(r('tell my')); this.onresult(r('tell my', 'tell my landlord the heater')); this.onresult(r('tell my', 'tell my landlord the heater', 'tell my landlord the heater is broken')); }, 30); } stop() { this.onend(); } abort() { this.onend(); } }; });
  await p.tap('#speak'); await p.waitForTimeout(200); ok('speak: shows Stop, writes once', (await p.innerText('#speak')).includes('Stop') && (await p.inputValue('#say')) === 'tell my landlord the heater is broken', await p.inputValue('#say'));
  await p.tap('#speak'); ok('speak: stops', (await p.innerText('#speak')).includes('Speak') && (await prompt(p)).startsWith('Write an email'));
  // Chrome's built-in AI, with a stand-in
  p = await open(phone, () => { Object.defineProperty(self, 'LanguageModel', { configurable: true, value: { availability: async () => 'available', create: async () => ({ prompt: async () => 'I need a note that tells my neighbour to turn the music down.', destroy() {} }) } }); });
  await p.fill('#say', 'neighbor music loud note pls'); await p.waitForTimeout(250); await p.tap('#more summary'); await p.tap('#local'); await p.waitForTimeout(300); ok('built-in AI rewrite lands', (await prompt(p)).includes('turn the music down'));

  ok('only the visit counter talks to the outside', out.length === 0 && visits.length > 0, out.join(' ')); ok('the counter never gets your words', !visits.some((v) => /landlord|heater|freezing/i.test(decodeURIComponent(v)))); ok('no errors', errs.length === 0, errs.join(' | '));
  await b.close(); console.log(bad.length ? `${bad.length} FAILED` : 'ALL PASS'); process.exit(bad.length ? 1 : 0);
})();
