// Jobs inside a kind that need their own prompt. A logo isn't a photo, and a eulogy isn't a blog post.
// The first one whose words match wins, and anything it leaves out comes from the kind in kinds.js.
import { lower, cap, subject, scene, shot } from './kinds.js';

const who = (ask, ...chips) => ({ id: 'who', part: 'audience', ask, chips });
const tone = (...chips) => ({ id: 'tone', part: 'tone', ask: 'how should it sound?', chips });
const line = (id, part, ask, chips, label, extra = {}) => ({ id, part, ask, chips, say: (v) => `${label}: ${lower(v)}.`, ...extra });

// "Rewrite my post" means the words already exist, so the prompt asks for those words and protects them.
const NOUN = 'linkedin post|blog post|post|caption|tweet|thread|bio|essay|article|blog|story|speech|report|newsletter|paragraph|intro(?:duction)?|draft|text|writing|piece|copy|toast|poem|review|statement|description';
const EDIT = new RegExp(`^(?!(?:write|create|draft|generate)\\b)(?:.*\\b)?(?:(?:re-?write|re-?word|re-?phrase|proof ?read|polish|shorten|edit|improve|fix|tighten|tidy(?: up)?|clean up|punch up)\\s+(?:(?:my|this|the|an?|our|that|these|some)\\s+)(?:[\\w'-]+\\s+){0,3}?(?:${NOUN})s?\\b|make (?:my|this|the) (?:[\\w'-]+\\s+){0,3}?(?:${NOUN})s?\\b.{0,30}\\b(?:better|shorter|longer|clearer|simpler|funnier|punchier|stronger|more|less|sound)\\b|(?:${NOUN})s?\\b.{0,30}\\b(?:want|need|have|trying) to (?:re-?write|re-?word|re-?phrase|shorten|fix|improve|edit|polish)\\b)|^(?:re-?write|re-?word|re-?phrase|proof ?read|polish) (?:this|it|that)\\b`, 'i');
const noun = (t) => (new RegExp(`\\b(${NOUN})s?\\b`, 'i').exec(t)?.[1] || 'text').toLowerCase().replace('linkedin', 'LinkedIn').replace(/^(blog|writing|copy|draft)$/, (w) => ({ blog: 'blog post' }[w] || 'text'));
const edit = (social) => ({
  edit: true,
  match: EDIT,
  lead: (t) => (/proof ?read/i.test(t) ? `Proofread my ${noun(t)} and fix the mistakes.` : social ? `Rewrite my ${noun(t)} so I can publish it as it is.` : `Rewrite my ${noun(t)} so it's clear and easy to read.`),
  context: (t) => (t.split(' ').length < 30 ? `I'll paste my ${noun(t)} under this message.` : ''),
  asks: [line('change', 'context', 'what should change?', ['Make it shorter', 'A stronger start', 'Simpler words', 'Sound more like me'], 'What to change'), who("who's reading it?", ...(social ? ['People who follow me', 'Customers', 'Employers', 'Friends'] : ['My teacher', 'Customers', 'My team', 'Anyone'])), tone('The way I talk', 'Friendly', 'Straight to the point', 'Professional')],
  format: (t, f) => (/proof ?read/i.test(t) ? [`The corrected ${noun(t)} first, ready to use.`, 'Then a short list of what you fixed and why.'] : [`The rewritten ${noun(t)} first, ready to use.`, social && 'Then 2 other first lines I could use.', social && f.platform === 'X' ? 'Under 280 characters, unless mine is a thread.' : /\b(shorter|shorten|too long)\b/i.test(t) ? 'Clearly shorter than mine.' : 'About the same length as mine, or shorter.', 'Then a short list of what you changed and why.']),
  rules: ['Keep my meaning, my facts and the way I talk.', "Don't add claims, numbers or stories I didn't write."],
  more: ['Use normal everyday words, the way a person talks.', 'Point out anything in mine that might be wrong.'],
  check: 'Compare it with my version, line by line. Where yours is no better, keep mine.',
});

export const VARIANTS = {
  video: [
    {
      match: /\banimate (this|my|the|an?|it)\b|\bimage[- ]to[- ]video\b|\bbring (this|my|the) (\w+ )?(photo|picture|image|pic) to life\b/i,
      lead: (t) => { const s = scene(t).replace(/^(?:animate|bring)\s+(?:(?:this|my|the|an?)\s+)?(?:\w+\s+)?(?:photo|picture|image|pic|drawing)(?:\s+to life)?\s*(?:of|so|where|with|and|to)?\s*/i, '').replace(/^animate\s+/i, '').replace(/^image[- ]to[- ]video\s*(?:of|for|prompt(?: for)?)?\s*/i, '').trim(); return `Animate the image I attach as one continuous shot.${s && !/^(?:my|the|an?|this)(?: \w+){0,2} (?:photo|picture|image|pic|drawing|selfie)$/i.test(s) ? ` What happens: ${s}.` : ''}`; },
      rules: ['Keep the face, clothes, colours and background exactly as they are in the image.', 'Nothing new appears. No cuts, no text and no watermark.'],
    },
    {
      match: /\b(ad|advert|commercial|promo)\b|\bfor (?:my|our) (?:\w+ ){0,2}(?:shop|store|brand|business|restaurant|salon|company|product)\b/i,
      lead: (t, f, a) => `${shot(a.style)} It's an ad for ${scene(t)}.`,
      asks: [line('show', 'context', 'what do we see?', ['Someone using it', 'The product on its own', 'One close-up detail', 'Before and after'], 'What we see'), { id: 'camera', part: 'format', ask: 'what does the camera do?', chips: ['Slowly moves closer', 'Circles around', 'Stays still'], say: (v) => `Camera: ${lower(v)}.` }, line('light', 'tone', "what's the mood?", ['Bright and clean', 'Dark and premium', 'Warm and cosy'], 'Mood and light')],
      rules: ["Keep the product's real shape, colour and logo the whole way through.", 'No made-up words on screen, no cuts and no watermark.'],
    },
  ],
  email: [
    {
      match: /\b(make|turn) (this|it|my \w+) (less|more|sound|polite|nicer|friendl|formal|professional|firm|short)|^(please )?(re-?write|re-?word|re-?phrase|soften|proof ?read|fix|check)\b|\btone (it |this )?down\b|\b(less|more) (angry|rude|harsh|aggressive)\b/i,
      lead: () => 'Rewrite my message so I can send it without editing it.',
      asks: [who("who's reading it?", 'My boss', 'A client', 'A company', 'A friend'), tone('Calm but firm', 'Friendly', 'Formal', 'Short and direct')],
      format: () => ['Only the rewritten message, ready to send.', 'About the same length as mine, or shorter.'],
      rules: ['Keep my meaning and every fact, name and date.', "Take out anything I'd regret sending."],
      check: 'Compare it with my version and make sure it still asks for the same thing.',
    },
    {
      match: /\b(reply|respond|answer|say back|write back)\b|\b(customer|client|guest) (wrote|says|said|is asking|asked|complain)/i,
      lead: (t) => (/\b(text|whatsapp|dm|sms)\b/i.test(t) ? 'Write a reply I can send without editing it.' : 'Write a reply I can send without editing it.'),
      format: () => ['Only the reply, ready to send.', 'Answer what they asked or complained about in the first line.', 'End with what happens next.', 'Under 120 words.'],
    },
    {
      match: /\bthank(s|[ -]?you)? (\w+ ){0,2}(note|card|letter|message|text|email)|\bthank(s|ing)?( you)? (to )?(my|our|him|her|them|for|[A-Z])|\b(to|and|just|say|saying) (thank|sorry)|\bsorry (note|card|message|text|for|i )|\bapolog|\bbirthday (card|message|wish|text|note)|\bcongrat|\bcondolence|\bget well|\bbest wishes|\bmiss you\b/i,
      lead: (t) => (/\bthank/i.test(t) ? 'Write a thank-you message I can send as it is.' : /\b(sorry|apolog)/i.test(t) ? 'Write an apology I can send as it is.' : 'Write a short personal message I can send as it is.'),
      asks: [who("who's it for?", 'A friend', 'Family', 'Someone at work', 'My partner'), line('moment', 'context', "what's one real detail to mention?", ['Something they did for me', 'A memory we share', 'How it made me feel'], 'Mention'), tone('Warm', 'Funny', 'Short and simple', 'From the heart')],
      format: () => ['2 versions: one short, one a little longer.', 'Under 80 words each.'],
      rules: ['Sound like a person talking. No greeting-card lines.', "Don't make up memories. Leave a [blank] where I should add one."],
      check: "Take out any line that could be sent to anybody. It should only fit this person.",
    },
  ],
  social: [
    edit(true),
    {
      match: /\b(bio|about me|profile (text|description))\b/i,
      lead: (t, f) => `Write a bio for my ${f.platform || 'social media'} profile.`,
      asks: [line('do', 'context', 'what do you do?', ['I run a business', "I'm a creator", "I'm looking for work", "I'm a student"], 'What I do'), who('who should follow you?', 'Customers', 'People like me', 'Employers', 'Friends'), tone('Friendly', 'Funny', 'Simple and clear', 'Professional')],
      format: (t, f) => ['5 versions, each clearly different.', f.platform === 'LinkedIn' ? 'Under 220 characters each.' : 'Under 150 characters each, so it fits.'],
      rules: ['Say what I do and why someone should follow me.', 'Only use facts I gave you. No "guru", "ninja" or "passionate about".'],
      check: 'Read each one as a stranger. If it could be anyone, rewrite it.',
    },
    {
      match: /\b(reply|respond|answer)\b.*\b(comment|review|troll|hate)\b|\b(comment|review)\b.*\b(reply|respond|answer)\b/i,
      lead: () => 'Write a public reply I can post as it is.',
      asks: [who("who's it to?", 'A happy customer', 'An angry customer', 'A troll', 'A fan'), tone('Kind and calm', 'Short and friendly', 'Funny', 'Professional')],
      format: () => ['3 versions, each under 50 words.'],
      rules: ["Don't argue, and don't promise anything I didn't mention.", "Remember everyone else can read it too."],
      check: 'Make sure a stranger reading it would be on my side.',
    },
  ],
  codefix: [
    {
      match: /\b(git|merge|rebase|commit|push(ed)?|pull|branch)\b/i,
      lead: () => 'Help me get out of this Git problem without losing any work.',
      context: "I'll paste the exact message and the output of git status under this.",
      format: ["What's going on, in one or two plain sentences.", 'The exact commands in order, with what each one does.', 'How I can check that nothing was lost.'],
      rules: ['Start with a safe backup of what I have.', 'Warn me clearly before any command that could delete work, like a force push or a hard reset.'],
      check: 'Go through the commands as if my work had no other copy.',
    },
    {
      match: /\b(query|postgres|mysql|sql|database|index)\b.*\b(slow|seconds|ms|performance|faster|timeout)\b|\b(slow|seconds|ms)\b.*\b(query|postgres|mysql|sql|database)\b/i,
      lead: () => 'Find out why this query is slow and tell me what to change.',
      context: "I'll paste the query, the table sizes and the query plan below.",
      format: ['The most likely cause first, and how to prove it.', 'Then the fix, with the exact SQL.', 'What to expect after it, and how to undo it.'],
      rules: ["Don't guess at numbers. If you need the query plan or the indexes, ask for them.", 'Tell me if a change could lock a table or slow down writes.'],
      check: 'Make sure the fix returns exactly the same rows.',
    },
  ],
  image: [
    {
      match: /\b(background|retouch|crop|brighten|upscale|photoshop)\b.*\b(white|remove|clean|blur|change|transparent|expensive|better)\b|\b(remove|change|edit|clean up|fix) (the |my |this )?(background|photo|picture|image)\b/i,
      lead: () => 'Edit the photo I attach.',
      about: true,
      asks: [line('light', 'tone', 'what should it feel like?', ['Clean and bright', 'Natural', 'Premium', 'Warm'], 'Feeling'), line('use', 'format', "what's it for?", ['My online shop', 'Social media', 'Printing'], "It's for")],
      rules: ['Change only what I asked for. Keep the real shape, colour and details of the thing in the photo, and keep the edges clean.'],
      more: ['Add one soft, natural shadow so it does not look cut out.'],
    },
    {
      match: /\b(logo|brand mark|emblem)\b/i,
      lead: (t, f, a) => `${{ 'Just a symbol': 'A simple symbol logo', 'Just the name': 'A wordmark logo' }[a.style] || 'A simple, memorable logo'} for ${subject(t)}.`,
      asks: [
        { id: 'style', part: 'goal', ask: 'what kind of logo?', chips: ['Symbol and name', 'Just a symbol', 'Just the name'], silent: true },
        line('light', 'tone', 'what should it feel like?', ['Friendly', 'Modern', 'Classic', 'Handmade'], 'Feeling'),
        line('colour', 'format', 'what colours?', ['Black and white', 'Warm colours', 'Natural greens', 'You choose'], 'Colours', { say: (v) => (/you choose/i.test(v) ? 'Colours: 2 that suit it.' : `Colours: ${lower(v)}.`) }),
      ],
      rules: ['Flat shapes and clean edges on a plain white background. It has to stay clear when it is tiny. No mockup, no shadows and no extra words.'],
      more: ['Give me 4 clearly different versions.', 'Avoid the first idea everyone in this business uses.'],
    },
    {
      match: /\btattoo\b/i,
      lead: (t) => `A tattoo design: ${subject(t).replace(/^(a |my )?tattoo( design)?( of| idea)?\s*/i, '')}.`,
      asks: [
        { id: 'style', part: 'goal', ask: 'what style?', chips: ['Fine line', 'Bold lines', 'Dots and shading', 'Minimal'], silent: false, say: (v) => `Style: ${lower(v)}.` },
        line('frame', 'format', 'how big?', ['Tiny', 'Size of a hand', 'Half sleeve'], 'Size'),
      ],
      parts: ['goal', 'format', 'rules'],
      rules: ['Black ink on a plain white background, drawn flat like a stencil. Keep lines far enough apart to age well. No skin, no hands and no text.'],
      more: ['Give me 4 versions from simplest to most detailed.'],
    },
    {
      match: /\b(poster|flyer|flier|banner|invitation|invite|menu|business card|brochure|cover|thumbnail)\b/i,
      lead: (t) => { const m = /\b(poster|flyer|flier|banner|invitation|invite|menu|business card|brochure|cover|thumbnail)\b/i.exec(t)[1].toLowerCase(); return `A design for ${/^[aeiou]/.test(m) ? 'an' : 'a'} ${m.replace('invite', 'invitation').replace('flier', 'flyer')}.`; },
      about: true,
      asks: [
        line('words', 'format', 'what words go on it?', ["I'll add them below", 'Just the title', 'No words, leave space'], 'Words', { say: (v) => (/below/i.test(v) ? "Words: I'll add them below. Spell them exactly as I write them." : /no words/i.test(v) ? 'Words: none. Leave clean space so I can add them.' : `Words: ${lower(v)}. Spell it exactly.`) }),
        line('light', 'tone', 'what should it feel like?', ['Fun', 'Elegant', 'Bold', 'Calm'], 'Feeling'),
        line('shape', 'format', 'what shape?', ['Tall', 'Square', 'Wide'], 'Shape'),
      ],
      rules: ['One thing should catch the eye first. Big readable title, lots of space, no more than 3 colours and 2 fonts.'],
      more: ['Give me 3 clearly different directions.'],
    },
  ],
  learn: [
    {
      match: /\b(difference|differ|vs\.?|versus|then or than|\w+ or \w+\?)/i,
      lead: () => "Explain the difference so I never mix them up again.",
      format: ['The difference in one sentence.', 'One clear example of each.', 'A quick trick to remember it.', 'Then 3 quick questions to test me. Wait for my answers.'],
      rules: ['Use everyday examples.', "If they overlap or people use them loosely, tell me."],
      check: 'Make sure the trick works for every example you gave.',
    },
    {
      match: /\blearn\b(?! (about|why|what|who))|\bteach me (to|how|basic|some)\b|\bget (into|better|good) (at|in)?\b|\bimprove my\b|\bhow (do i|can i|to) (play|read (music|the notes|notes|tarot|a map|knitting)|draw|speak|code|swim|sing|knit|sew|type|juggle|dance|whistle)\b/i,
      lead: () => 'Teach me this skill, starting from where I am now.',
      asks: [
        { id: 'level', part: 'audience', ask: 'where are you starting from?', chips: ['Total beginner', 'I know a bit', 'I want to get really good'], fact: 'learner', label: "Where I'm starting", say: (v) => ({ 'Total beginner': "I'm starting from zero.", 'I know a bit': 'I know the basics.', 'I want to get really good': "I'm past the basics and want to get really good." }[v] || `${cap(v)}.`) },
        line('time', 'context', 'how much time do you have?', ['10 minutes a day', '1 hour a day', 'Weekends only'], 'Time I have'),
        line('why', 'context', 'why do you want to learn it?', ['For work', 'For school', 'For fun'], 'Why I want it'),
      ],
      format: ['The few things that matter most first, so I get results early.', 'A simple week-by-week path for the first month.', 'One small thing I can do today in 10 minutes.', 'How to tell that I am getting better.'],
      rules: ["Don't send me a long list of links. Teach me directly.", 'Tell me the mistake most beginners make, and how to avoid it.'],
      check: 'Make sure the first step needs nothing I might not have.',
    },
  ],
  job: [
    {
      match: /\b(salary|pay ?rise|raise|negotiat|offer)\b/i,
      lead: () => 'Help me ask for the pay I want.',
      format: ['Exactly what to say, word for word, in under 5 sentences.', 'The best time and way to ask.', 'What to say if they say no, or "not now".'],
      rules: ["Base it on what I've done. If you need examples from me, ask.", 'Tell me to check current pay for my job and area, and where to look. Don\'t guess the numbers.'],
      check: 'Make sure it sounds confident and friendly.',
    },
    {
      match: /\b(interview|tell me about yourself|questions? (they|will they)|panel)\b/i,
      lead: () => 'Get me ready for this interview.',
      format: ["The 8 questions they're most likely to ask.", 'For each one, what they really want to know and how I should answer.', '3 smart questions I can ask them.'],
      rules: ["Don't invent experience for me. Show me how to use what I've really done.", 'Keep answers short enough to say in under a minute.'],
      check: 'Make sure every answer sounds like a person talking.',
    },
    {
      match: /\b(gap|career break|fired|laid off|redundan|changing careers?|switch(ing)? careers?|move (in)?to)\b/i,
      lead: () => 'Help me explain my background so it works in my favour.',
      format: ['Two or three sentences I can say out loud.', 'One line I can put on my CV.', 'The follow-up question they might ask, and how to answer it.', 'The skills I already have that count for the new job.'],
      rules: ['Be honest and calm about it. No apologising and no made-up reasons.', "If you need to know more about my experience, ask me."],
      check: 'Say it out loud in your head. Shorten anything that sounds nervous.',
    },
    {
      match: /\blinked ?in\b/i,
      lead: () => 'Improve my LinkedIn profile so the right people contact me.',
      format: ['3 headlines to choose from, under 220 characters.', 'An About section under 200 words, with the strongest line first.', 'A short list of what you changed and why.'],
    },
  ],
  sheet: [
    {
      match: /\b(tracker|track|template|stock|inventory|timesheet|rota|schedule|budget|log|make (me )?an?|create|build|set ?up|need an? (?!formula))\b/i,
      lead: () => 'Design a simple spreadsheet for this, ready for me to build.',
      asks: [
        { id: 'app', part: 'context', ask: 'which app?', chips: ['Google Sheets', 'Excel'], fact: 'sheet', say: (v) => `I'm using ${v}.` },
        line('device', 'context', 'where will you fill it in?', ['On my phone', 'On a computer', 'Both'], "Where I'll fill it in"),
        { id: 'level', part: 'audience', label: 'About me', ask: 'how much do you know?', chips: ['Total beginner', 'I know a bit', "I'm experienced"], say: (v) => ({ 'Total beginner': "I'm a total beginner, so explain every step.", 'I know a bit': 'I know the basics.', "I'm experienced": "I'm experienced, so keep it short." }[v] || `${v}.`) },
      ],
      format: ['The column names in order, with 3 example rows.', 'Every formula, ready to paste, and the cell it goes in.', 'Simple steps to set it up.'],
      rules: ['Keep it as small as possible. Every column has to earn its place.', 'Make it hard to break: use drop-downs where I would otherwise type.'],
      check: 'Work through the example rows and show me that the totals are right.',
    },
  ],
  summary: [
    {
      match: /\b(chapter|act) \d|\b(book|novel|play|film|movie|episode|romeo|macbeth|hamlet|animal farm|gatsby|mockingbird|of mice and men)\b/i,
      lead: () => 'Summarise this for me.',
      asks: [{ id: 'size', part: 'format', ask: 'how short?', chips: ['5 sentences', '10 bullet points', 'One page'], fact: 'length', say: (v) => `Length: ${lower(v)}.` }, who("what's it for?", 'School', 'A test', 'Just me')],
      format: ['What happens, in order, in plain words.', 'Who the main people are and what they want.', 'The big ideas, and the one moment people get asked about most.'],
      rules: ["If you're not sure about a detail, say so. Don't fill gaps with guesses.", 'Short quotes only if you are certain of the exact words.'],
      check: 'Make sure I could answer a question about it after reading this.',
    },
    {
      match: /\b(my (essay|text|speech|paragraph|story|article|report|post)|make (this|it) shorter|shorten|cut (it|this|down)|trim|word (limit|count)|under \d+ words|max(imum)? \d+)\b/i,
      lead: () => 'Shorten my text without losing what matters.',
      asks: [{ id: 'size', part: 'format', ask: 'how short?', chips: ['Half as long', '100 words', 'One paragraph'], fact: 'length', say: (v) => `Length: ${lower(v)}.` }, who("who's reading it?", 'My teacher', 'Customers', 'My boss', 'Everyone')],
      format: ['Only the shorter version, ready to use.', 'Then one line on what you cut.'],
      rules: ['Keep my voice, my main points and any quotes, names, dates and numbers.', 'Cut repetition and filler before you cut ideas.'],
      check: 'Count the words and make sure it fits the limit.',
    },
  ],
  plan: [
    {
      match: /\b(business plan|marketing plan|launch)\b/i,
      lead: () => 'Write a simple plan for this business that I can act on.',
      asks: [line('stage', 'context', 'where are you now?', ['Just an idea', 'About to start', 'Already running'], 'Where I am now'), line('budget', 'context', "what's the budget?", ['Almost nothing', 'A few thousand', 'I have funding'], 'Budget', { fact: 'budget' }), who("who's the plan for?", 'Just me', 'A bank', 'A partner', 'Investors')],
      format: ['One page: what it is, who buys it, how it makes money, what it costs.', 'A table of monthly costs and income, with your guesses marked as guesses.', 'The first 5 things to do, in order.', 'The 3 biggest risks and what to do about each.'],
      rules: ["Don't make up market numbers. Tell me what to look up and where.", 'Plain words. No business jargon.'],
      check: 'Look for the number that would sink the plan if it was wrong, and point it out.',
    },
    {
      match: /\b(trip|travel|vacation|holiday|visit(ing)?|itinerary|honeymoon|getaway|days? in|weekend in|road ?trip)\b/i,
      format: ['A day-by-day table with times, what to do and the rough cost.', 'What to book first, in order.', 'One backup for bad weather or a closed place.'],
    },
    {
      match: /\b(exams?|revis(e|ion)|study|finals|coursework|homework|syllabus)\b/i,
      lead: () => 'Make me a study plan I can stick to.',
      asks: [line('time', 'context', 'how long have you got?', ['A few days', '2 weeks', 'A month', 'All term'], 'Time I have', { fact: 'time' }), line('weak', 'context', 'what worries you most?', ['Remembering facts', 'Understanding it', 'Getting started', 'Running out of time'], 'What worries me most'), who('what level is it?', 'School', 'College', 'University', 'A work exam')],
      format: ['A day-by-day table that covers my weakest topics first.', 'Short sessions with breaks, and at least one full rest each week.', 'How to test myself each day.', 'What to do in the next 20 minutes.'],
      rules: ['Plan around the days I said I am busy.', 'Leave catch-up time. I will miss a day.'],
    },
    {
      match: /\b(5k|10k|marathon|run(ning)?|gym|work ?outs?|fit(ness)?|exercise|muscle|stretch|yoga|swim|weights?)\b/i,
      lead: () => 'Make me a training plan I can follow as it is.',
      asks: [{ id: 'level', part: 'audience', ask: 'where are you starting from?', label: "Where I'm starting", chips: ['Total beginner', 'I used to be fit', 'I train already'], say: (v) => `${cap(lower(v))}.` }, line('time', 'context', 'how many days a week?', ['2 days', '3 days', '5 days'], 'Days a week', {}), line('kit', 'context', 'what do you have?', ['Nothing, just me', 'A few weights', 'A gym'], 'What I have')],
      format: ['A week-by-week table that builds up slowly.', 'What to do in the very first session.', 'How to adjust if a week feels too hard, or if I miss one.'],
      rules: ['Put rest days in, and start easier than I think I need.', 'Tell me the warning signs that mean stop and see a doctor.'],
    },
    {
      match: /\b(meals?|dinner|lunch|cook|recipes?|diet|groceries|food shop)\b/i,
      lead: () => 'Plan my meals so I can shop once and cook without thinking.',
      asks: [who("who's eating?", 'Just me', '2 of us', 'A family with kids'), line('budget', 'context', "what's the budget?", ['As cheap as possible', 'Somewhere in the middle', 'Happy to spend'], 'Budget', { fact: 'budget' }), line('limits', 'context', 'anything to leave out?', ['No limits', 'Vegetarian', 'Halal', 'No nuts'], 'Food limits')],
      format: ['A table with the days and meals.', 'One shopping list, grouped by shop section.', 'Short steps for each meal, with the time it takes.'],
      rules: ['Use what I already have first, and reuse ingredients so nothing goes to waste.', 'Normal supermarket food. Nothing that takes over 40 minutes on a weekday.'],
      check: 'Check every ingredient in the meals is on the shopping list.',
    },
    {
      match: /\b(wedding|party|birthday|bbq|event|shower|reunion|ceremony|fundraiser|conference|meet ?up)\b/i,
      lead: () => 'Plan this event so nothing gets forgotten.',
      format: ['A checklist by date, from now until the day.', 'A timeline for the day itself.', 'A simple budget table.', 'What to book first.'],
      rules: ['Be realistic about time and money. Leave some of both spare.', 'Point out what people usually forget.'],
    },
  ],
  ideas: [
    {
      match: /\b(names?|gamertag|username|handle|slogans?|taglines?|titles?)\b/i,
      asks: [line('tone', 'tone', 'what should it feel like?', ['Simple', 'Funny', 'Classy', 'Unusual'], 'Feeling'), who("who's it for?", 'Customers', 'A baby', 'A pet', 'My channel'), line('limit', 'context', 'any limits?', ['Short', 'Easy to say', 'Works in two languages', 'None'], 'Limits', { say: (v) => (/^none$/i.test(v) ? 'No limits.' : `It has to be: ${lower(v)}.`) })],
      format: ['A list, each with a few words on why it works.', 'Then your top 3.'],
      rules: ['Skip the obvious ones.', 'Easy to say, easy to spell, and no accidental bad meanings.'],
      check: 'Say each one out loud in your head. Replace any that sound awkward. Remind me to check if the name is already taken.',
    },
    {
      match: /\b(gifts?|presents?|secret santa|stocking)\b/i,
      asks: [who("who's it for?", 'A parent', 'A friend', 'Someone at work', 'A child'), line('limit', 'context', "what's the budget?", ['Under 20', 'Under 50', 'Under 100', 'Something I can make'], 'Budget', { fact: 'budget' }), line('like', 'context', 'what do they love?', ['Being outdoors', 'Cooking', 'Reading', 'Tech'], 'What they love')],
      format: ['A list with the rough price and why they would like it.', 'Then your top 3, and which one is safest.'],
      rules: ['Skip mugs, candles and gift cards unless you have a special reason.', 'Make each one clearly different.'],
      check: "Replace anything that could be for anyone. It should fit this person.",
    },
  ],
  research: [
    {
      match: /\b(is it true|true that|really|actually|myth|who (invented|discovered|won|was|wrote)|when (did|was)|where (do|can) i (look|find|apply)|how (many|much|old|long|far))\b/i,
      lead: () => 'Find out the real answer and show me where it comes from.',
      asks: [line('use', 'audience', "what's it for?", ['Just curious', 'School', 'Work', 'A decision I have to make'], "It's for", { label: "What it's for", say: (v) => `${cap(lower(v))}.` }), line('where', 'context', 'which country are you in?', ['United States', 'United Kingdom', 'India'], 'Where I live')],
      format: ['The short answer first, in two sentences.', 'Then the proof, with a link to each source.', 'What people often get wrong about it.'],
      rules: ["Search for current information. Don't rely on memory for dates or numbers.", "If sources disagree or nobody really knows, say so."],
      check: 'Make sure the link really says what you claim it says.',
    },
  ],
  write: [
    edit(false),
    {
      match: /\b(eulogy|funeral|passed (away|and|last|on)|few words|toast|speech|best man|maid of honou?r|vows)\b/i,
      lead: (t) => (/\b(eulogy|funeral|passed)\b/i.test(t) ? 'Help me write the words I want to say about them.' : 'Write a speech I can read out loud.'),
      asks: [line('size', 'format', 'how long?', ['1 minute', '3 minutes', '5 minutes'], 'It should take', { fact: 'length' }), line('detail', 'context', "what's one story to include?", ['How we met', 'Something funny they did', 'What they taught me'], 'Include'), tone('Warm', 'Funny and kind', 'Simple and honest')],
      format: ['The speech, ready to read, in short spoken sentences.', 'One small true detail near the start, so people can picture them.', 'A last line that is easy to say.'],
      rules: ["Only use what I tell you. Never make up memories. Put a [blank] where a story of mine would help.", 'No famous quotes and no big words.'],
      check: 'Read it at speaking speed and make it fit the time.',
    },
    {
      match: /\b(story|poem|tale|rhyme|fairy)\b/i,
      asks: [who("who's it for?", 'Young kids', 'Teenagers', 'Adults'), line('size', 'format', 'how long?', ['1 page', '3 pages', 'A few lines'], 'Length', { fact: 'length' }), tone('Funny', 'Cosy', 'Exciting', 'A bit sad')],
      format: ['The finished piece, ready to read out.', 'Start in the middle of something happening.', 'Give it a title.'],
      rules: ['Show what happens with small, clear details.', 'No moral spelled out at the end.'],
      check: 'Cut the part that a child would skip.',
    },
    {
      match: /\b(essay|year \d+|grade \d+|school (project|report|work)|assignment|argument(ative)?|persuasive|for and against|should schools|\d+ words should)\b/i,
      lead: () => 'Help me write this essay.',
      asks: [line('side', 'context', 'which side are you on?', ['For it', 'Against it', 'Both sides', 'Not sure yet'], 'My side'), who('what level?', 'Middle school', 'High school', 'University'), line('size', 'format', 'how long?', ['300 words', '500 words', '1,000 words'], 'Length', { fact: 'length' })],
      format: ['A short outline first.', 'Then a draft with one clear point in each paragraph.', 'A list of facts I should check before I hand it in.'],
      rules: ['Match my level, so it sounds like me.', "Don't make up sources, quotes or numbers."],
      check: 'Make sure every paragraph backs up the main point.',
    },
    {
      match: /\b(product description|listing|etsy|ebay|amazon|for sale|advert for|airbnb|menu)\b/i,
      lead: () => 'Write a description that makes the right person want it.',
      asks: [who("who's buying?", 'Parents', 'Gift buyers', 'Professionals', 'Bargain hunters'), line('size', 'format', 'how long?', ['2 sentences', '100 words', 'A full page'], 'Length', { fact: 'length' }), tone('Friendly', 'Classy', 'Fun', 'Just the facts')],
      format: ['A title people would search for.', 'What it does for them in the first line, then the details.', 'Size, material and what comes with it as a short list.'],
      rules: ['Only use details I gave you. Leave a [blank] for sizes or materials I missed.', 'No "high quality", "perfect for any occasion" or exclamation marks.'],
      check: 'Make sure it answers the first question a buyer would ask.',
    },
  ],
  general: [
    edit(false),
    {
      match: /\b(postgres\w*|mysql|mongo\w*|redis|database|kubernetes|k8s|docker|nginx|terraform|aws|gcp|azure|heroku|linux|server|cluster|load balancer|replication|downtime|ci\/cd|pipeline|dns|ssl|deploy\w*|migrat(?:e|ing|ion)\w*)\b/i,
      lead: () => 'Help me plan this technical job and do it safely.',
      asks: [line('runs', 'context', 'where does it run?', ['AWS', 'Google Cloud', 'My own server', "I'm not sure"], 'Where it runs'), line('down', 'context', 'can it go offline?', ['No downtime', 'A few minutes is fine', "It isn't live yet"], 'Going offline')],
      format: ['The approach you recommend and why, in a few lines.', 'The steps in order, with the exact commands or settings for each.', 'After each step, how I can tell it worked.', 'How to undo it if something goes wrong.'],
      rules: ["Say which versions and settings you're assuming.", 'Warn me clearly before any step that could lose data or take something offline.', "If you're not sure about something, say so."],
      more: ['Give me a way to practise this on a copy first.'],
      check: 'Go through the steps as if this were live, and fix the one most likely to fail.',
    },
    {
      match: /\b(translat\w*|traduc\w*|al ingl[eé]s|(in|to|into) (spanish|french|german|italian|hindi|arabic|chinese|japanese|portuguese|urdu|polish|english)|how do (you|i) say)\b/i,
      lead: () => 'Translate this the way a native speaker would say it.',
      asks: [who("who's reading it?", 'A friend', 'Someone at work', 'An official', 'A stranger'), tone('Casual', 'Polite', 'Formal')],
      format: ['The translation first, ready to copy.', 'How to say it out loud, if the alphabet is different.', 'One line on anything that could be taken the wrong way.'],
      rules: ['Keep the meaning. Change the wording where it would sound odd.', 'Keep names and numbers as they are.'],
      check: 'Translate it back in your head and make sure it still says the same thing.',
    },
    {
      match: /\b(what does .* mean|meaning of|what do(es)? (they|he|she) mean|is (she|he) (mad|angry|upset))\b/i,
      lead: () => 'Tell me what this really means.',
      asks: [who('who said it?', 'My boss', 'Someone at work', 'A friend', 'A company'), line('next', 'context', 'what do you want to do about it?', ['Just understand it', 'Reply', 'Fix things'], 'What I want to do')],
      format: ['What it usually means, in one or two sentences.', 'The other way it could be meant.', 'What I could say back, if I need to.'],
      rules: ["Don't assume the worst. Tell me how sure you are."],
      check: 'Make sure I would know what to do next.',
    },
    {
      match: /\d+\s?(%|percent|\+|\*|\/|times|plus|minus|divided)|\b(calculate|work out|how much is|convert|percent(age)?|split .*\d|how much does (everyone|each))\b|\d\s?(g|kg|ml|l|oz|lbs?|cm|km|miles|cups?|f|c)\b.* in (cups|grams|ounces|kg|pounds|miles|km|celsius|fahrenheit|inches|cm|ml)\b/i,
      lead: () => 'Work this out and show me how.',
      asks: [who("what's it for?", 'Everyday life', 'School', 'Work')],
      parts: ['goal', 'audience', 'format', 'rules', 'check'],
      format: ['The answer first, on its own line.', 'Then each step, so I could do it myself next time.'],
      rules: ['Say which way you rounded.', "If the question could mean two things, show both."],
      check: 'Do the sum a second way and make sure it matches.',
    },
    {
      match: /\b(stains?|smells?|leak(ing|s|y)?|clean|remove|get .{0,30}(rid|out|off)|fix|repair|unblock|broken|stuck|squeak\w*|mou?ld\w*|ants|mice|flies|moths|noise|blocked|won'?t (start|turn|open|close|stop)|keeps? (running|beeping|tripping|dripping|turning|making|freezing)|not working|never rises|carpet|toilet|tap|boiler|radiator|drain|wi-?fi|slow)\b/i,
      lead: () => 'Help me sort this out at home.',
      asks: [line('have', 'context', 'what do you have?', ['Normal cleaning stuff', 'Basic tools', 'Nothing yet'], 'What I have'), line('tried', 'context', 'what have you tried?', ['Nothing yet', 'The obvious things', 'I called someone'], "What I've tried"), { id: 'level', part: 'audience', label: 'About me', ask: 'how handy are you?', chips: ['Not at all', 'A bit', 'Very'], say: (v) => ({ 'Not at all': "I'm not handy, so explain every step.", 'A bit': 'I can do simple jobs.', Very: "I'm good with tools." }[v] || `${v}.`) }],
      format: ['The most likely cause first.', 'Then numbered steps, starting with the easiest and cheapest thing to try.', 'How to tell if it worked.'],
      rules: ['Warn me first about anything that could hurt me or cause damage, like mixing cleaners, gas or electricity.', 'Tell me when to stop and call a professional.'],
      check: 'Make sure each step is safe for someone who has never done it.',
    },
  ],
};
