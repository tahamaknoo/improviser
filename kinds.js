// Every kind of request Improviser understands. To add one, copy a block and change the words.
//
//   match   words that point to this kind, with how strongly they point
//   lead    the first line of the prompt
//   asks    the "Yes, and..." questions. `part` is the highlighter colour it fills in
//   format / rules / check   what good looks like for this kind of work
//   more    extra lines used by the "More detail" button

const who = (chips, ask = "who's it for?") => ({ id: 'who', part: 'audience', ask, chips });
const tone = (...chips) => ({ id: 'tone', part: 'tone', ask: 'how should it sound?', chips });
const level = { id: 'level', part: 'audience', label: 'About me', ask: 'how much do you already know?', chips: ['Total beginner', 'I know a bit', "I'm experienced"],
  say: (v) => ({ 'Total beginner': "I'm a total beginner, so explain every step and skip the jargon.", 'I know a bit': 'I know the basics, so explain only the tricky parts.', "I'm experienced": "I'm experienced, so keep explanations to a minimum." }[v] || `${v}.`) };

// Only call it an email when they said so, or when it's going to someone you'd email.
const medium = (t) => (/\be-?mail/i.test(t) ? 'email' : /\bletter\b/i.test(t) ? 'letter' : /\b(text|whatsapp|dm|message|sms|note)\b/i.test(t) || !/\b(boss|manager|landlord|agent|client|customer|supplier|company|bank|school|teacher|professor|prof|hr|recruiter|council|insurance|invoice|airline|hotel|lawyer|accountant)\b/i.test(t) ? 'message' : 'email');

export const KINDS = [
  {
    id: 'email', name: 'Email or message',
    match: [[/\b(e-?mails?|mail)\b/, 5], [/\b(reply|respond|message|dm|whatsapp|letter)\b/, 3], [/\btext (my|him|her|them|a)\b/, 4], [/\b(tell|ask|remind|thank|apologi[sz]e to|complain to|inform|convince)\s+(my|the|a|him|her|them|our)\b/, 4], [/\b(landlord|boss|manager|client|hr|professor)\b/, 1.5]],
    lead: (t) => `Write ${{ letter: 'a letter', message: 'a message', email: 'an email' }[medium(t)]} I can send without editing it.`,
    asks: [
      who(['My boss', 'A client', 'A company', 'A friend'], "who's reading it?"),
      { id: 'result', part: 'context', ask: 'what should they do after reading it?', chips: ['Reply', 'Fix it', 'Say yes', 'Just know about it'], say: (v) => `I want them to ${lower(v)}.` },
      tone('Friendly', 'Polite but firm', 'Formal', 'Warm'),
    ],
    format: (t) => [medium(t) === 'email' && 'A subject line under 8 words.', 'The point in the first two sentences, then only the details they need.', 'One clear ask at the end, with a date if it needs one.', 'Under 150 words.'],
    rules: ['No stiff openers like "I hope this email finds you well."', "Don't make up names, dates or promises. If a fact is missing, leave a [blank] for me."],
    more: ['Use normal everyday words, the way a person talks.', "Don't blame or threaten, even if I sound annoyed."],
    check: "Read it once as the person receiving it. If they'd have to ask what I want, fix that first.",
  },
  {
    id: 'social', name: 'Social post',
    match: [[/\b(caption|hashtags?|tweets?|thread|carousel)\b/, 6], [/\b(instagram|tiktok|linkedin|facebook|threads|twitter|pinterest)\b/, 4], [/\b(post|bio)\b/, 2.5], [/\bx post\b/, 5], [/\bgo viral\b/, 2]],
    lead: (t, f) => f.count > 1 && /\b(posts|captions|tweets)\b/i.test(t) ? `Write ${f.count} ${{ X: 'posts for X', LinkedIn: 'LinkedIn posts' }[f.platform] || `${f.platform ? `${f.platform} ` : ''}${/captions/i.test(t) ? 'captions' : 'posts'}`}.` : !f.platform && /\bthread\b/i.test(t) ? 'Write a thread I can post.' : !f.platform && /\bcaption\b/i.test(t) ? 'Write a caption I can post.' : `Write ${{ Instagram: 'an Instagram caption', LinkedIn: 'a LinkedIn post', X: /thread/i.test(t) ? 'a thread for X' : 'a post for X', TikTok: 'a TikTok caption', Facebook: 'a Facebook post', Pinterest: 'a Pinterest description', Threads: 'a Threads post', YouTube: 'a YouTube community post' }[f.platform] || 'a social media post'}.`,
    asks: [
      { id: 'platform', part: 'format', ask: 'where are you posting it?', chips: ['Instagram', 'X', 'LinkedIn', 'TikTok'], fact: 'platform', silent: true },
      who(['People near me', 'Business owners', 'Beginners', 'My friends'], 'who should stop and read it?'),
      { id: 'next', part: 'context', ask: 'what should they do next?', chips: ['Comment', 'Buy or book', 'Follow me', 'Share it'], say: (v) => `After reading, I want people to ${lower(v)}.` },
      tone('Friendly', 'Funny', 'Straight to the point', 'Inspiring'),
    ],
    format: (t, f) => [f.count > 1 ? 'Each one with a clearly different idea.' : '3 versions, each with a clearly different angle.', 'A first line that makes someone stop scrolling. No warm-up.', { X: 'Under 280 characters each, unless I asked for a thread.', LinkedIn: 'Short lines with space between them, under 200 words.', Instagram: 'Under 80 words, then 3 to 5 hashtags that fit.', TikTok: 'One or two lines, then 3 hashtags that fit.' }[f.platform] || 'Short enough to read in ten seconds.'],
    rules: ['Use the real details I gave you and never invent any.', 'No hype words like "amazing", "game-changer" or "unlock".'],
    more: ['One idea per post. Cut anything that competes with it.', "Write it so it makes sense to someone who's never heard of me."],
    check: "For each version, ask if you'd stop for that first line. If not, rewrite it.",
  },
  {
    id: 'script', name: 'Video script',
    match: [[/\bscript\b/, 5], [/\b(youtube|reels?|shorts?|tiktok) (video|script|idea)\b/, 4], [/\b(voice ?over|podcast|vlog)\b/, 4], [/\b(reels?|video)\b/, 2.5]],
    lead: () => 'Write a video script I can read out loud.',
    asks: [
      { id: 'length', part: 'format', ask: 'how long is the video?', chips: ['30 seconds', '60 seconds', '3 minutes', '10 minutes'], fact: 'length', say: (v) => `It has to fit in ${lower(v)}.` },
      who(['Beginners', 'Business owners', 'People my age', 'Fans of the topic'], "who's watching?"),
      { id: 'next', part: 'context', ask: 'what should they do at the end?', chips: ['Follow me', 'Comment', 'Visit my website', 'Nothing, just enjoy it'], say: (v) => (/nothing/i.test(v) ? "Don't ask viewers for anything at the end." : `At the end, I want viewers to ${lower(v)}.`) },
      tone('Calm and clear', 'Fast and funny', 'Like a story', 'Serious'),
    ],
    format: ['An opening line for the first 3 seconds that makes people need the answer.', 'Two columns: what I say, and what we see on screen.', 'Short sentences that sound natural when spoken.'],
    rules: ['Every line has to earn the next one. Cut anything I could skip.', "Only use facts you're sure of, and list them so I can check."],
    more: ['Change something on screen every 4 to 6 seconds.', 'Give me 3 different opening lines to pick from.'],
    check: 'Time it at about 150 spoken words a minute and trim it until it fits.',
  },
  {
    id: 'codefix', name: 'Fix my code',
    match: [[/\b(bug|debug|stack ?trace|exception|traceback|syntax error|undefined)\b/, 6], [/\berror\b/, 3.5], [/\b(not working|doesn'?t work|doesnt work|isn'?t working|broken|crash(es|ing)?|fix|wont|won't)\b/, 2], [/\b(code|script|function|app|api|css|html|python|javascript|react|sql|java|php|typescript|button|website|site|page|server|login)\b/, 2]],
    need: /\b(code|script|function|app|api|css|html|python|javascript|react|sql|java|php|typescript|button|website|site|page|server|bug|debug|exception|traceback|login|error)\b/i,
    lead: () => 'Find out why this is broken and fix it.',
    asks: [
      { id: 'sees', part: 'context', ask: 'what goes wrong?', chips: ['I get an error', "It's the wrong result", 'Nothing happens', "It's slow"], say: (v) => `${{ "It's the wrong result": 'It runs, but the result is wrong.', 'I get an error': "I get an error. I'll paste the exact message below." }[v] || `${v}.`}` },
      level,
      { id: 'stack', part: 'context', ask: "what's it built with?", chips: ['HTML and CSS', 'JavaScript', 'Python', 'Not sure'], fact: 'stack', say: (v) => (/not sure/i.test(v) ? "I'm not sure what it's built with, so work that out first." : `It's built with ${v}.`) },
    ],
    context: "I'll paste the code under this message.",
    format: ['The cause first, in one or two plain sentences.', 'Then the smallest change that fixes it, with the lines before and after.', 'How I can check that it works.'],
    rules: ["Don't guess. If you need another file or the full error, ask me for it.", "Don't rewrite or rename anything that isn't part of the problem."],
    more: ['If there are a few possible causes, list them from most to least likely.', "Point out anything else that looks risky, but don't change it."],
    check: 'Walk through the fixed code with a real example and tell me what happens.',
  },
  {
    id: 'codebuild', name: 'Build an app or site',
    match: [[/\b(build|code|develop|program|make|create)\b.*\b(app|website|web ?site|site|landing page|game|tool|bot|extension|calculator|script|dashboard|plugin)\b/, 5], [/\b(html|css|javascript|python|react|api|database)\b/, 2], [/\b(landing page|web app|chrome extension|portfolio site)\b/, 3]],
    lead: () => 'Build this for me, all the way to something I can open and use.',
    asks: [
      { id: 'where', part: 'context', ask: 'where will it run?', chips: ['In a browser', 'On a phone', 'On my computer', 'Not sure'], say: (v) => (/not sure/i.test(v) ? 'Tell me the simplest place to run it.' : `It should run ${lower(v)}.`) },
      level,
      { id: 'stack', part: 'format', ask: 'any tools it has to use?', chips: ['Plain HTML and JavaScript', 'Python', 'React', 'You choose'], fact: 'stack', say: (v) => (/you choose/i.test(v) ? 'Pick the simplest tools that do the job and tell me why.' : `Use ${v}.`) },
      { id: 'look', part: 'tone', ask: 'how should it look?', chips: ['Clean and simple', 'Bold and fun', 'Dark', 'Like a pro product'], label: 'How it should look' },
    ],
    format: ["The simplest version that fully works. No extras I didn't ask for.", 'Complete files I can copy, each with its file name.', 'The exact steps to run it.'],
    rules: ['No placeholder code and no "add the rest here".', "If something important is unclear, ask me before you build."],
    more: ['Make it work on a phone screen too.', 'Show a clear message when something goes wrong, so it never just breaks.'],
    check: 'Test the main thing it does and one thing that could go wrong, and tell me what you tested.',
  },
  {
    id: 'image', name: 'Image', paragraph: true,
    match: [[/\b(image|picture|photo|pic|illustration|drawing|logo|poster|wallpaper|painting|thumbnail|portrait|avatar|icon)\b/, 5], [/\b(draw|paint|render|sketch)\b/, 4], [/\b(midjourney|dall-?e|stable diffusion|flux)\b/, 6]],
    lead: (t, f, a) => `${{ Photo: 'A realistic photo', Illustration: 'A flat illustration', '3D': 'A clean 3D render', Watercolour: 'A loose watercolour painting' }[a.style] || (a.style ? `${cap(a.style)} style image` : /\blogo\b/i.test(t) ? 'A simple logo' : 'An image')} of ${subject(t)}.`,
    asks: [
      { id: 'style', part: 'goal', ask: 'what style?', chips: ['Photo', 'Illustration', '3D', 'Watercolour'], silent: true },
      { id: 'light', part: 'tone', ask: "what's the mood?", chips: ['Golden sunset light', 'Bright and clean', 'Dark and moody', 'Soft and cosy'], say: (v) => `Mood and light: ${lower(v)}.` },
      { id: 'frame', part: 'format', ask: 'how close are we?', chips: ['Close-up', 'Full scene', 'From above', 'Wide and epic'], say: (v) => `Framing: ${lower(v)}, with one clear subject and nothing competing with it.` },
      { id: 'shape', part: 'format', ask: 'what shape?', chips: ['Square', 'Tall for phones', 'Wide'], say: (v) => `Shape: ${{ Square: 'square, 1:1', 'Tall for phones': 'tall, 9:16', Wide: 'wide, 16:9' }[v] || lower(v)}.` },
    ],
    parts: ['goal', 'tone', 'format', 'rules'],
    format: [], rules: (t) => [`No text, no watermark and no border.${/\b(man|woman|girl|boy|person|people|kid|child|baby|family|friends?|me|her|him|portrait|couple|chef|teacher|doctor|wedding|king|queen|princess|knight|wizard|player|dancer|singer)\b/i.test(t) ? ' Natural-looking hands and faces.' : ''}`],
    more: ['Keep the background simple so the subject stands out.', 'Use no more than 3 main colours.'],
  },
  {
    id: 'learn', name: 'Learn something',
    match: [[/\b(explain|teach|understand|learn|eli5|what does .* mean|how does|how do .* work|what is|what are|whats|what's|why (is|are|do|does))\b/, 4], [/\b(exam|study|homework|revision|revise|lesson|quiz|class|chapter)\b/, 3]],
    lead: () => 'Teach me this so I really understand it.',
    asks: [
      { id: 'level', part: 'audience', ask: 'where are you starting from?', chips: ['Total beginner', 'I know a bit', "I'm 10 years old", 'I have an exam'], fact: 'learner', label: "Where I'm starting", say: (v) => ({ 'Total beginner': "I'm starting from zero.", 'I know a bit': 'I know the basics but I get lost in the details.', "I'm 10 years old": "Explain it the way you would to a curious 10-year-old.", 'I have an exam': 'I have an exam on it, so focus on what usually comes up.' }[v] || `${v}.`) },
      { id: 'why', part: 'context', ask: 'why do you want to know?', chips: ['For school', 'For work', 'To use it myself', 'Just curious'], say: (v) => `Why I want to know: ${lower(v)}.` },
      { id: 'depth', part: 'format', ask: 'how deep should it go?', chips: ['The 2-minute version', 'A proper lesson', 'A step-by-step course'], say: (v) => `How deep: ${lower(v)}.` },
    ],
    format: ['The answer in one sentence first.', 'Then one everyday example I can picture.', 'Explain every new word the moment you use it.', 'Finish with 3 quick questions to test me, then wait for my answers.'],
    rules: ["Don't simplify it so much that it becomes wrong.", "If experts disagree or you're not sure, say so."],
    more: ['Show me the mistake most beginners make.', 'Tell me the one thing to learn next.'],
    check: 'Look for any step where a beginner would get lost, and fill it in.',
  },
  {
    id: 'job', name: 'CV or job hunt',
    match: [[/\b(resume|résumé|cv|cover letter|job interview|interview|linkedin profile)\b/, 7], [/\b(job application|apply for|applying|hired|recruiter|job)\b/, 2.5]],
    lead: (t) => (/cover letter/i.test(t) ? 'Write a cover letter that gets me an interview.' : /interview/i.test(t) ? 'Get me ready for this interview.' : 'Improve my CV so it gets me an interview.'),
    asks: [
      { id: 'role', part: 'context', ask: 'what job is it?', chips: ["I'll paste the job ad", 'Office job', 'Tech job', 'My first job'], say: (v) => (/paste/i.test(v) ? "I'll paste the job ad below. Match what they ask for." : `The job: ${lower(v)}.`) },
      { id: 'stage', part: 'audience', ask: 'where are you in your career?', chips: ['Just starting', 'A few years in', 'Senior', 'Changing careers'], say: (v) => `${cap(lower(v))}.`, label: 'About me' },
      tone('Confident', 'Friendly', 'Formal'),
    ],
    format: (t) => (/interview/i.test(t) && !/cover letter|cv|resume/i.test(t)
      ? ["The 8 questions they're most likely to ask.", 'For each one, what they really want to know and how I should answer.', '3 smart questions I can ask them.']
      : ['The finished text, ready to copy.', 'The strongest, most relevant thing about me in the top third.', 'A short list of what you changed and why.']),
    rules: ['Never invent experience, numbers or skills. If a result is missing, ask me for it.', 'Cut empty words like "hard-working", "passionate" and "team player".'],
    more: ['Use the same words the job ad uses, where they honestly fit me.', 'Keep a CV to one page, or two if I have over 10 years of experience.'],
    check: "Read it like a recruiter with 10 seconds. If my best point isn't obvious, move it up.",
  },
  {
    id: 'sheet', name: 'Spreadsheet',
    match: [[/\b(excel|spreadsheet|google sheets?|formula|vlookup|xlookup|pivot|csv)\b/, 7], [/\b(column|row|cells?)\b/, 2]],
    lead: () => 'Help me get this working in my spreadsheet.',
    asks: [
      { id: 'app', part: 'context', ask: 'which app?', chips: ['Google Sheets', 'Excel'], fact: 'sheet', say: (v) => `I'm using ${v}.` },
      level,
      { id: 'cols', part: 'context', ask: 'what are your columns called?', chips: ["I'll paste a few rows"], say: (v) => (/paste/i.test(v) ? "I'll paste a few example rows below." : `My columns: ${v}.`) },
    ],
    format: ['The exact formula, ready to paste, and the cell it goes in.', 'One line on what each part does.', 'How to copy it down to the other rows.'],
    rules: ['Say what happens with empty cells, or text where a number should be.', 'If you need my column names, ask instead of guessing.'],
    more: ['If there is an easier way without a formula, tell me.'],
    check: 'Try it on a small made-up example and show me the result.',
  },
  {
    id: 'summary', name: 'Summarise',
    match: [[/\b(summari[sz]e|summary|tl;?dr|key points|shorten|condense|main points)\b/, 6]],
    lead: () => 'Summarise the text I paste below.',
    asks: [
      { id: 'who', part: 'audience', ask: "who's it for?", chips: ['Just me', 'My boss', 'My class', 'A client'], say: (v) => (/just me/i.test(v) ? "It's for me, so I can decide if the full thing is worth reading." : `It's for ${lower(v)}, who hasn't read it.`) },
      { id: 'size', part: 'format', ask: 'how short?', chips: ['One sentence', '5 bullet points', 'One page'], fact: 'length', say: (v) => `Length: ${lower(v)}.` },
    ],
    parts: ['goal', 'audience', 'format', 'rules', 'check'],
    format: ['The main point in one sentence, then the key points.', 'Anything I need to do or decide, on its own line.'],
    rules: ["Only use what's in the text. Don't add outside facts.", 'Keep names, numbers and dates exactly as written.'],
    more: ['Tell me what the text leaves out that I should ask about.'],
    check: 'Compare it with the original and fix anything that changed the meaning.',
  },
  {
    id: 'plan', name: 'Make a plan',
    match: [[/\b(plan|itinerary|schedule|routine|roadmap|checklist|budget)\b/, 4], [/\b(trip|travel|vacation|holiday|visit|weekend)\b/, 4], [/\b(workout|gym|diet|meal|recipes?|lose weight|marathon|wedding|party|event)\b/, 3], [/\b(organi[sz]e|prepare)\b/, 2]],
    lead: () => 'Make me a plan I can follow as it is.',
    asks: [
      { id: 'time', part: 'context', ask: 'how long have you got?', chips: ['A weekend', 'One week', 'One month', 'No deadline'], fact: 'time', say: (v) => `Time I have: ${lower(v)}.` },
      { id: 'budget', part: 'context', ask: "what's the budget?", chips: ['As cheap as possible', 'Somewhere in the middle', 'Happy to spend'], fact: 'budget', say: (v) => `Budget: ${lower(v)}.` },
      who(['Just me', 'Me and my partner', 'Family with kids', 'A group of friends'], "who's it for?"),
    ],
    parts: ['goal', 'context', 'audience', 'format', 'rules', 'check'],
    format: (t) => (/\b(trip|travel|vacation|holiday|visit|itinerary)\b/i.test(t)
      ? ['A day-by-day table with times, what to do and the rough cost.', 'What to book first, in order.', 'One backup for bad weather or a closed place.']
      : ['A simple day-by-day or week-by-week table that fits on one page.', 'The first thing to do today.', 'How to catch up if I miss a day.']),
    rules: ['Be realistic about time and energy. Leave gaps.', 'Tell me which prices, times or facts I need to check myself, because they change.'],
    more: ['Give me one cheaper swap and one worth-it upgrade.', 'Say what you would skip if I had half the time.'],
    check: 'Find the thing most likely to go wrong and build in a way around it.',
  },
  {
    id: 'ideas', name: 'Get ideas',
    match: [[/\b(ideas?|brainstorm|suggestions?|inspiration)\b/, 5], [/\b(names?|slogans?|taglines?|titles?)\b.*\b(for|ideas?)\b/, 4], [/\b(gift|what should i (make|do|cook|buy|get))\b/, 3], [/\bcome up with\b/, 3]],
    lead: (t, f) => `Give me ${f.count || '10'} ${/\bgifts?\b/i.test(t) ? 'gift ideas' : /\bslogans?|taglines?\b/i.test(t) ? 'slogans' : /\btitles?\b/i.test(t) ? 'titles' : /\bnames?\b/i.test(t) ? 'names' : 'ideas'} I wouldn't come up with on my own.`,
    asks: [
      who(['Me', 'Customers', 'My family', 'Beginners']),
      { id: 'limit', part: 'context', ask: 'any limits?', chips: ['Not much money', 'Not much time', 'No experience', 'None'], fact: 'budget', say: (v) => (/^none$/i.test(v) ? 'No limits, so think big.' : `My limits: ${lower(v)}.`) },
      { id: 'tone', part: 'tone', ask: 'how bold should they be?', chips: ['Safe and simple', 'Fresh', 'A bit wild'], label: 'How bold' },
    ],
    format: ['One line each, with why it could work.', 'Then your top 3, with the first step for each.'],
    rules: ['Skip the obvious ones everybody says first.', 'Make each one clearly different, so I get real choice.'],
    more: ['Include one idea that breaks my limits but would be worth it.', 'Tell me which one is the fastest to try this week.'],
    check: "Replace any idea that wouldn't work with my limits.",
  },
  {
    id: 'research', name: 'Compare or research',
    match: [[/\b(compare|versus|vs\.?|difference between|best|cheapest|which (one|is|laptop|phone))\b/, 4], [/\b(research|find out|look up|reviews?|worth (it|buying)|recommend)\b/, 4], [/\b(laptop|phone|car|camera|headphones|insurance|software|hosting)\b/, 2], [/\bbuy(ing)?\b/, 1.5]],
    lead: () => 'Look into this and give me a straight answer.',
    asks: [
      { id: 'matters', part: 'context', ask: 'what matters most to you?', chips: ['Price', 'Quality', 'Easy to use', 'Lasts a long time'], say: (v) => `What matters most to me: ${lower(v)}.` },
      { id: 'use', part: 'audience', ask: 'what will you use it for?', chips: ['Everyday use', 'Work', 'School', 'A gift'], say: (v) => `${cap(lower(v))}.`, label: "What I'll use it for" },
      { id: 'budget', part: 'context', ask: "what's the budget?", chips: ['As cheap as possible', 'Somewhere in the middle', 'Happy to spend'], fact: 'budget', say: (v) => `Budget: ${lower(v)}.` },
    ],
    parts: ['goal', 'context', 'audience', 'format', 'rules', 'check'],
    format: ['Your answer first, in two sentences.', 'Then a table of the real options, compared on what matters to me.', 'Then when I should pick something else.'],
    rules: ["Search for current information and link it. Don't rely on memory for prices, dates or numbers.", 'Keep facts and your opinion apart, and say how sure you are.'],
    more: ['Include what real owners complain about.', 'Tell me if it is smarter to wait or buy used.'],
    check: 'Double-check the facts your answer depends on.',
  },
  {
    id: 'decide', name: 'Help me decide',
    match: [[/\b(should i|decide|decision|torn between|advice|worth it|what would you do)\b/, 5], [/\b(quit|move to|break up|accept|choose between)\b/, 2.5]],
    lead: () => 'Help me think this through and decide.',
    asks: [
      { id: 'matters', part: 'context', ask: 'what matters most to you?', chips: ['Money', 'Happiness', 'Time', 'Safety'], say: (v) => `What matters most to me: ${lower(v)}.` },
      { id: 'when', part: 'context', ask: 'when do you have to decide?', chips: ['Today', 'This week', 'This month', 'No rush'], say: (v) => `When I have to decide: ${lower(v)}.` },
      { id: 'tone', part: 'tone', ask: 'how honest should it be?', chips: ['Gentle', 'Honest', 'Brutally honest'], label: 'How to talk to me' },
    ],
    parts: ['goal', 'context', 'tone', 'format', 'rules', 'check'],
    format: ["What I'm really choosing between, in one sentence.", 'The strongest case for each side.', "What you'd do in my place, and why."],
    rules: ["Tell me the truth even if it's not what I want to hear.", "Don't just list pros and cons. Say which ones matter most here."],
    more: ['Tell me what people usually regret in this situation.', 'Suggest a small way to test it before I commit.'],
    check: 'Tell me the one thing that would change your answer.',
  },
  {
    id: 'write', name: 'Write something',
    match: [[/\b(blog|article|essay|story|speech|poem|newsletter|report|product description|book|chapter|toast)\b/, 5], [/\b(write|writing|draft|rewrite)\b/, 2.5], [/\b(about)\b/, 0.5]],
    lead: (t) => { const m = /\b(blog post|blog|article|essay|short story|story|speech|poem|newsletter|report|product description|toast)\b/i.exec(t); const w = m ? m[1].toLowerCase().replace(/^blog$/, 'blog post') : 'piece'; return `Write ${/^[aeiou]/.test(w) ? 'an' : 'a'} ${w} for me.`; },
    asks: [
      who(['Beginners', 'Customers', 'My teacher', 'Friends and family'], "who's reading it?"),
      { id: 'size', part: 'format', ask: 'how long?', chips: ['Short, 300 words', 'Medium, 800 words', 'Long, 1,500 words'], fact: 'length', say: (v) => `Length: ${lower(v)}.` },
      { id: 'point', part: 'context', ask: "what's the one thing they should remember?", chips: ['How to do it', 'Why it matters', 'What to avoid'], say: (v) => `The one thing they should remember: ${lower(v)}.` },
      tone('Simple and friendly', 'Serious', 'Funny', 'Like a story'),
    ],
    format: ['The finished piece, ready to use.', 'A strong first line that gets straight into it.', 'Short paragraphs that are easy to read on a phone.'],
    rules: ["Use real, specific details. If you're not sure a fact is true, leave it out or flag it.", 'No filler like "in today\'s world" or "in conclusion".'],
    more: ['Give me 3 title options.', 'Mix short and long sentences so it sounds human.'],
    check: 'Cut every sentence that says nothing new, then read it again from the top.',
  },
  {
    id: 'general', name: 'Something else', match: [],
    lead: () => 'Help me with this.',
    asks: [
      who(['Just me', 'Work', 'A friend', 'Customers']),
      { id: 'shape', part: 'format', ask: 'what should the answer look like?', chips: ['Step by step', 'A short list', 'A table', 'Just the answer'], say: (v) => `Give it to me as: ${lower(v)}.` },
      tone('Simple and friendly', 'Straight to the point', 'Detailed'),
    ],
    format: ['The answer first, then the explanation.', 'Real examples where they help.'],
    rules: ["Be specific. Skip general advice I've heard before.", "If you're not sure about something, say so."],
    more: ['Tell me the most common mistake people make with this.'],
    check: 'Make sure I could act on your answer right away without asking what you meant.',
  },
  // Read from plain words in engine.js, because the trained reader has never seen AI video requests. Keep this one last.
  {
    id: 'video', name: 'AI video', paragraph: true, direct: true,
    match: [[/\b(kling|higgsfield|veo|sora|seedance|hailuo|runway ?ml|text to video|image to video)\b/, 6], [/\b(ai|animated?|cinematic|anime) (video|clip|animation|movie|short film)\b/, 5], [/\b(video|clip|animation|animate)\b/, 2]],
    lead: (t, f, a) => `${shot(a.style)} The scene: ${scene(t)}.`,
    asks: [
      { id: 'style', part: 'goal', ask: 'what should it look like?', chips: ['A real film', 'Anime', '3D animation', 'Filmed on a phone'], silent: true, fact: 'look' },
      { id: 'camera', part: 'format', ask: 'what does the camera do?', chips: ['Slowly moves closer', 'Follows them', 'Circles around', 'Stays still'], say: (v) => `Camera: ${{ 'Slowly moves closer': 'one slow, steady move closer', 'Follows them': 'follows the action smoothly at the same distance', 'Circles around': 'one slow circle around the subject', 'Stays still': 'completely still, like it is on a tripod' }[v] || lower(v)}.` },
      { id: 'light', part: 'tone', ask: "what's the mood?", chips: ['Golden sunset light', 'Dark and moody', 'Bright and clean', 'Neon at night'], say: (v) => `Mood and light: ${lower(v)}.` },
      { id: 'pace', part: 'context', ask: 'how fast is it?', chips: ['Slow motion', 'Normal speed', 'Fast and intense'], fact: 'pace', say: (v) => `Speed: ${lower(v)}.` },
    ],
    parts: ['goal', 'context', 'tone', 'format', 'rules'],
    format: ['One clear action from start to finish, with real weight in every movement.'],
    rules: ['Faces, clothes, shapes and colours stay the same from the first second to the last.', 'No cuts, no text on screen and no watermark.'],
    more: ['Small things move too, like cloth, hair, dust or water.', 'The background stays simple so the action is easy to follow.'],
  },
];

export const lower = (s) => { const t = String(s).trim().replace(/[.!]+$/, ''); return /^(I|I'm|I'll)\b|^[A-Z]{2,}|^[A-Z][a-z]+ [A-Z]/.test(t) ? t : t.charAt(0).toLowerCase() + t.slice(1); };
export const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
// "make me a picture of a dog on a beach" -> "a dog on a beach"
export function subject(t) {
  let s = t.replace(/[.!?]+$/, '').trim();
  const thing = /\b(?:logo|tattoo)s?\b(?:(?!\b(?:for|of|with)\b).){0,30}\b(?:for|of|with)\s+(.{3,})$/i.exec(s);
  if (thing) return lower(thing[1]);
  s = s.replace(/^(i |we )?(want|need|would like|am looking for|looking for)( you to)?\s+|^(please|can you|could you)\s+/i, '')
    .replace(/^(make|create|draw|paint|generate|design|render|sketch|give|get)\s+(me\s+)?/i, '')
    .replace(/^(an?|the|some)?\s*((\w+\s+)?(image|picture|photo|pic|illustration|drawing|painting|logo|poster|wallpaper|portrait|icon|avatar|thumbnail)s?)\s+(of|for|with|showing|about)\s+/i, (m, a, b, c) => (c && !/^(nice|cool|good|great|simple|ai)\s/i.test(c) ? `${c.trim()} ` : ''));
  return s ? lower(s) : 'the subject';
}

// "kling prompt for a samurai in the rain" -> "a samurai in the rain". Video tools only need the scene.
const MAKER = 'kling(?: ?(?:ai|\\d(?:\\.\\d)?))*|higgsfield|veo(?: ?\\d(?:\\.\\d)?)?|sora(?: ?\\d)?|seedance(?: ?\\d(?:\\.\\d)?)?|hailuo|runway(?: ?ml)?|pika|luma|grok imagine';
export function scene(t) {
  let s = t.replace(/[.!?]+$/, '').trim()
    .replace(new RegExp(`\\s*\\b(?:in|with|using|on|via|for)\\s+(?:${MAKER})\\b(?=$|[.,!?])`, 'gi'), '')
    .replace(/^(i |we )?(want|need|would like|am looking for|looking for)( you to)?\s+|^(please|can you|could you)\s+/i, '')
    .replace(/^(make|create|generate|give|get|write|do|produce)\s+(me\s+)?/i, '');
  // Peel off "video of", "kling 4.5 prompt" and friends, however they're stacked.
  const front = [new RegExp(`^(?:an?|the|some)?\\s*(?:${MAKER})\\b[\\s,:]*`, 'i'),
    /^prompts?\s*(?:for|of|about|:|,)?\s+/i,
    /^(?:an?|the|some)?\s*(?:(?:short|quick|cool|nice|good|great|ai|realistic|cinematic|animated|anime|3d|\d+[- ]?(?:sec(?:ond)?s?|s))\s+)*(?:(?:video|image|animation)\s+)?(?:video|clip|animation|movie|film|prompt|shot|reel|ad|advert|commercial|promo)s?\s*(?:prompt\s*|video\s*)?(?:of|for|about|showing|where|with|:)\s+/i];
  for (let i = 0, was = ''; i < 5 && was !== s; i++) { was = s; for (const re of front) s = s.replace(re, '').trim(); }
  return s ? lower(s) : 'the subject';
}
export const shot = (style) => {
  const look = { 'A real film': 'realistic film', Anime: 'anime', '3D animation': 'polished 3D animation', 'Filmed on a phone': 'phone' }[style];
  if (look === 'phone') return 'One continuous shot that looks filmed on a phone, slightly handheld.';
  return look ? `One continuous shot, ${look} style.` : style ? `One continuous shot, ${lower(style)} style.` : 'One continuous, cinematic shot.';
};
