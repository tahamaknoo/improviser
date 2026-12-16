// node test/engine.test.mjs
import assert from 'node:assert/strict';
import { KINDS, improveText, tidy } from '../engine.js';

const reads = { // messy request -> the kind it should be read as
  'tell my landlord the heater is broken again its been 2 weeks im freezing': 'email',
  'reply to this client who wants discount but i dont wanna give': 'email',
  'write email to my boss asking for friday off': 'email',
  'insta caption for my bakery new croissants': 'social',
  'linkedin post about me getting a new job': 'social',
  'write a tweet about how i quit sugar': 'social',
  'script for a 30 sec reel about why cats purr': 'script',
  'youtube video script on saving money for students': 'script',
  'my website button doesnt work when i click it': 'codefix',
  'getting error cannot read property of undefined in react': 'codefix',
  'python code not working pls fix': 'codefix',
  'make me a website for my dog walking business': 'codebuild',
  'build an app that tracks my water': 'codebuild',
  'create a simple snake game': 'codebuild',
  'make a picture of a cat riding a bike in paris': 'image',
  'logo for my coffee shop called bean there': 'image',
  'draw a dragon eating ramen': 'image',
  'explain black holes': 'learn',
  'how does the stock market work im a total beginner': 'learn',
  'help me understand photosynthesis i have an exam tomorrow': 'learn',
  'what is an API': 'learn',
  'fix my resume for a marketing job': 'job',
  'cover letter for nurse position': 'job',
  'i have a job interview on monday help': 'job',
  'excel formula to add only numbers above 100': 'sheet',
  'google sheets how do i count duplicates': 'sheet',
  'summarize this article in 5 bullet points': 'summary',
  'tldr this pdf for my boss': 'summary',
  'plan a 5 day trip to japan for me and my wife under $2000': 'plan',
  'workout plan to lose weight im lazy': 'plan',
  'meal plan for the week cheap': 'plan',
  'plan my sons birthday party this weekend': 'plan',
  'gift ideas for my dad he has everything': 'ideas',
  'name ideas for a candle business': 'ideas',
  'give me 5 youtube title ideas for a cooking channel': 'ideas',
  'business ideas with no money': 'ideas',
  'best laptop for college under 600 dollars': 'research',
  'iphone vs samsung which is better': 'research',
  'is it worth buying an electric car': 'research',
  'should i quit my job and start a business': 'decide',
  'should i move to london or stay': 'decide',
  'write a blog post about morning routines': 'write',
  'write me a short story about a lost robot for my kids': 'write',
  'essay on climate change 800 words': 'write',
  'speech for my best friends wedding make it funny': 'write',
  'my sourdough never rises': 'general',
  'help': 'general',
  'how to get rid of ants in kitchen': 'general',
};
for (const [text, kind] of Object.entries(reads)) assert.equal(improveText({ raw: text }).kind.id, kind, text);

const tidied = {
  'write email to my boss asking for friday off': 'Write an email to my boss asking for Friday off.',
  'tell my landlord the heater is broken again its been 2 weeks im freezing': "Tell my landlord the heater is broken again. It's been 2 weeks. I'm freezing.",
  'how does the stock market work im a total beginner': "How does the stock market work? I'm a total beginner.",
  'email my prof but idk how to say it': "Email my prof but I don't know how to say it.",
  'make me an iPhone app': 'Make me an iPhone app.', 'check example.com and me@site.com': 'Check example.com and me@site.com.', '': '',
};
for (const [a, b] of Object.entries(tidied)) assert.equal(tidy(a), b);

// Words that already exist get edited. New ones get written.
for (const raw of ['rewrite my post about', 'fix this post i wrote for linkedin about hiring its too long', 'post i want to rewrite about remote work', 'make my linkedin post shorter and less salesy', 'proofread my essay on climate change', 'rewrite this', 'improve this paragraph']) {
  const { text } = improveText({ raw });
  assert.ok(/^(Rewrite|Proofread) my /.test(text) && /I'll paste my /.test(text), `${raw}\n${text}`);
}
for (const raw of ['write a blog post about how to polish the floor', 'write a post about how ai will rewrite the rules of business', 'story about a man who has to rewrite a letter', 'linkedin post about fixing my bad habits']) assert.ok(!/I'll paste my /.test(improveText({ raw }).text), raw);
assert.ok(/undo it/.test(improveText({ raw: 'migrate our postgres 12 to 16 with zero downtime' }).text));

for (const k of KINDS) for (const refine of [{}, { short: true }, { more: true, simple: true, options: true, ask: true }]) for (const pick of [-1, 0, 1, 2, 3]) {
  const answers = pick < 0 ? {} : Object.fromEntries(k.asks.map((a) => [a.id, a.chips[pick] || a.chips[0]]));
  const { text, after, before, parts } = improveText({ raw: 'something i need help with for my shop', kind: k.id, answers, refine });
  const where = `${k.id} ${pick} ${JSON.stringify(refine)}\n${text}`;
  assert.ok(text.length > 40, where);
  assert.ok(!/undefined|null|\[object|\.\.(?!\.)|\s\.|: \.|—/.test(text), where);
  assert.equal(new Set(text.split('\n').filter((l) => l.startsWith('- '))).size, text.split('\n').filter((l) => l.startsWith('- ')).length, `repeated line: ${where}`);
  assert.ok(after.length <= parts.length && before.every((p) => parts.includes(p)), where);
}
console.log(`ok: ${Object.keys(reads).length} requests read right, ${KINDS.length} kinds checked`);
