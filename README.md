# Improviser

**Type it messy. Get a great prompt.**

Say what you want in your own words, typos and all. Improviser turns it into a prompt that works in ChatGPT, Claude, Gemini or any other AI, and shows you why each part is there.

### [Use it here](https://tahamaknoo.github.io/improviser/)

Free. No sign-up, no API key, and nothing you type gets sent to a server.

![Typing a messy request and watching it turn into a clean prompt](docs/demo.gif)

## How it works

1. **Type it like you'd say it.** "tell my landlord the heater is broken again its been 2 weeks im freezing" is enough.
2. **Answer a question or two.** It spots what's missing and asks, with answers you can tap.
3. **Copy the prompt**, or open it straight in your AI app.

You can then make it shorter, more detailed or simpler, ask for two versions, have the AI question you first, or paste something you like so it copies the style.

## Before and after

You type:

> tell my landlord the heater is broken again its been 2 weeks im freezing

You get:

```text
Write an email I can send without editing it.

What it's about: Tell my landlord the heater is broken again. It's been 2 weeks. I'm freezing. What I want to happen: they fix a problem.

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

Emails and messages, social posts, video scripts, fixing code, building apps and sites, images, learning something, CVs and job hunting, spreadsheets, summaries, plans and trips, ideas, research, decisions, and general writing.

## Add your own

Every kind of request is one short block in [`kinds.js`](kinds.js): the words that point to it, the questions to ask, and what good looks like. Copy a block, change the words, and it shows up in the app. Pull requests are welcome.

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
| `engine.js` | Cleans up the words, works out the request and writes the prompt |
| `kinds.js` | What it knows about each kind of request |
| `examples.js` | The before and after examples |
| `card.js` | Draws the picture you can share |
| `app.js` | The page itself |

In Chrome on some computers, there's also a button that uses Chrome's own built-in AI to tidy your words. It runs on your device too.

## Licence

[MIT](LICENSE). The fonts, Shantell Sans and Atkinson Hyperlegible Next, are under the SIL Open Font License. Their licences are in [`fonts`](fonts).
