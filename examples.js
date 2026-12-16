// The before and after examples, and the quick ones under the pad.
// The replies are written as short examples of what an AI sends back. Keep them free of made-up facts.

export const TRY = [
  { name: 'Angry landlord email', text: 'tell my landlord the heater is broken again its been 2 weeks im freezing' },
  { name: 'Bakery caption', text: 'insta caption for my bakery new croissants' },
  { name: 'Broken button', text: 'my website button doesnt work when i click it' },
  { name: 'Black holes', text: 'explain black holes' },
  { name: 'Cat on a bike', text: 'make a picture of a cat riding a bike in paris' },
  { name: 'Quit my job?', text: 'should i quit my job and start a business' },
];

export const SHOW = [
  {
    tab: 'An email',
    text: 'tell my landlord the heater is broken again its been 2 weeks im freezing',
    answers: { result: 'They fix a problem', tone: 'Polite but firm' },
    weak: ['Dear [Landlord\'s Name],', 'I hope this message finds you well. I am writing to bring to your attention an issue regarding the heating system in my residence. I would greatly appreciate it if you could look into this matter at your earliest convenience.', 'Thank you for your time and understanding.'],
    strong: ['Subject: Heater broken for 2 weeks', 'Hi [name],', "The heater has broken again, and I've been without heat for two weeks. The flat is freezing.", 'Please send someone to fix it by [date]. I can let them in on [days].', 'Can you reply today with a time?'],
    point: 'The first one is so polite it never asks for anything. The second one gets a date.',
  },
  {
    tab: 'A caption',
    text: 'insta caption for my bakery new croissants',
    answers: { who: 'People near me', next: 'Buy or book', tone: 'Funny' },
    weak: ['✨ Indulge in the buttery goodness of our NEW croissants! 🥐 Flaky, golden and baked to perfection. Treat yourself today! 😍', '#croissant #bakery #foodie #yum #instafood'],
    strong: ['1. These croissants have more layers than your family group chat.', '2. Warning: do not eat our new croissants over a keyboard. Or in a car. Or wearing black.', '3. New croissants today. Your diet can start again tomorrow, it always does.', 'Come get one while they\'re warm.'],
    point: 'Every bakery has posted the first one. You get three real options with the second.',
  },
  {
    tab: 'Learning something',
    text: 'explain black holes',
    answers: { level: "I'm 10 years old", why: 'Just curious', depth: 'The 2-minute version' },
    weak: ['Black holes are astrophysical objects described by solutions to the Einstein field equations, in which a singularity is enclosed by an event horizon. They are characterised by mass, charge and angular momentum...'],
    strong: ['A black hole is a place where gravity pulls so hard that even light can\'t get out.', 'Picture a river speeding up towards a waterfall. Far away, you can swim back. Near the edge, nobody is fast enough. A black hole has an edge like that too, called the event horizon.', 'Quick question: if no light gets out, what would it look like?'],
    point: 'Same question. One of them you can explain to a friend tonight.',
  },
  {
    tab: 'A trip',
    text: 'plan a 5 day trip to japan for me and my wife under $2000',
    answers: {},
    weak: ['Day 1: Arrive in Tokyo and explore the city.', 'Day 2: Visit temples and shrines.', 'Day 3: Enjoy the local food.', 'Day 4: Take a day trip.', 'Day 5: Do some shopping and depart.'],
    strong: ['Day 2, Tokyo', '08:00 Senso-ji temple before the crowds. Free.', '11:30 Lunch at Ameyoko market.', '15:00 Nothing planned. You\'ll be jet-lagged.', 'If it rains: swap the afternoon for the Tokyo National Museum.', 'Check first: $2,000 is tight for two if it has to cover flights.'],
    point: "The first is a list of days. The second is a plan, and it tells you what could go wrong.",
  },
];

// One line people can copy for each of the seven parts.
export const LESSON = {
  goal: 'Write an email I can send without editing it.',
  context: "The heater has been broken for 2 weeks, and it's the second time.",
  audience: "It's for my landlord.",
  tone: 'Polite but firm.',
  format: 'Under 150 words, with a subject line.',
  rules: "Don't make anything up. Leave a [blank] if you're missing a fact.",
  check: 'Read it once as my landlord before you answer.',
};
