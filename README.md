# Improviser

**Type it messy. Get a great prompt.**

Say what you want in your own words, typos and all. Improviser turns it into a prompt that works in ChatGPT, Claude, Gemini or any other AI, and shows you why each part is there.

### [Use it here](https://tahamaknoo.github.io/improviser/)

Free. No sign-up, no API key, and nothing you type gets sent to a server. The live site counts visits with Cloudflare Web Analytics, without cookies.

![Typing a messy request and watching it turn into a clean prompt](docs/demo.gif)

## How it works

1. **Type it like you'd say it** on the yellow side. You can also speak or paste. "tell my landlord the heater is broken again its been 2 weeks im freezing" is enough.
2. **Read the refined version** on the right. It's there as you type, with nothing to press. It works out what you need (an email, a logo, a study plan) and you can pick another type from the row on top.
3. **Copy it** and paste it into your AI.

Want it better? Say how it should sound, make it shorter or more detailed, ask for two versions, or have it copy a style you like. All of that is optional.

## Before and after

You type:

> tell my landlord the heater is broken again its been 2 weeks im freezing

You get:

```text
Write an email I can send without editing it.

What it's about: Tell my landlord the heater is broken again. It's been 2 weeks. I'm freezing. I want them to fix it.

Who it's for: My landlord.

How it should sound: Polite but firm.

What I want back:
- A subject line under 8 words.
- The point in the first two sentences, then only the details they need.
- One clear ask at the end, with a date if it needs one.
- Under 150 words.

Rules:
- No stiff openers like "I hope this email finds you well."
- Don't make up names, dates or promises. If a fact is missing, leave a [blank] for me.

Before you answer: Read it once as the person receiving it. If they'd have to ask what I want, fix that first.
```

## The seven parts of a good prompt

| Part | Why it matters |
| --- | --- |
| What you want | Vague asks get vague answers. |
| What's going on | AI can't see your life. Two lines of background go a long way. |
| Who it's for | A boss, a child and an expert need different answers. |
| How it sounds | Leave it out and you get the default AI voice. |
| What you get back | Say the shape and length, or you get an essay. |
| What to avoid | A couple of limits stop it making things up. |
| A last check | It catches its own mistakes before you see them. |

The first two do most of the work.

## What it knows how to ask for

Emails and messages, social posts, images, AI videos, plans, learning something, writing, CVs and job hunting, ideas, decisions, summaries, comparisons, video scripts, fixing code, building apps and sites, spreadsheets, and anything else.

Inside those it knows the difference between a logo and a photo, a 5k plan and a trip, a eulogy and a product description.

## Make it better

- The prompts live in [`kinds.js`](kinds.js) and [`variants.js`](variants.js) as short blocks of plain words: the questions to ask, what to get back, what to avoid.
- The row of types and their icons are in [`types.js`](types.js).
- If it reads your request as the wrong type, open an issue with the words you typed. That's the most useful thing you can send.

## Run it yourself

It's plain HTML, CSS and JavaScript. There's nothing to install or build.

```sh
git clone https://github.com/tahamaknoo/improviser
cd improviser
python3 -m http.server 4600
```

Then open http://localhost:4600.

`npm test` checks the engine. `test/use.cjs` clicks through the whole page with [Playwright](https://playwright.dev).

## How it's built

| File | What it does |
| --- | --- |
| `reader.js`, `weights.js` | A tiny trained model (54 KB zipped) that works out what kind of request it is |
| `engine.js` | Cleans up the words and writes the prompt |
| `kinds.js`, `variants.js` | What a good prompt looks like for each kind of request |
| `types.js` | The row of types on top |
| `examples.js` | The before and after examples |
| `card.js` | Draws the picture you can share |
| `app.js` | The page itself |

On 160 requests it had never seen, the reader picked the right type 82% of the time. The shipped version also learned from those 160. When it picks wrong, the right one is a tap away.

In Chrome on some computers, there's also a button that uses Chrome's own built-in AI to tidy your words. It runs on your device too.

## Licence

[MIT](LICENSE). The fonts, Shantell Sans and Atkinson Hyperlegible Next, are under the SIL Open Font License. Their licences are in [`fonts`](fonts).
