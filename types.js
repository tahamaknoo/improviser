// The sliding row on top of the pad: order, short name, icon and a messy example for each kind in kinds.js.
// In the drawings, class "s" is the shape that gets filled with colour. "b" hides what's behind it.

export const TYPES = [
  { id: 'email', name: 'Email or text', like: 'an email or message', example: 'tell my landlord the heater is broken again its been 2 weeks im freezing',
    icon: '<path class="s" d="M5 12.6C5 11 6 10 7.5 10h25c1.5 0 2.5 1 2.5 2.6v15.9c0 1.6-1 2.5-2.5 2.5h-25C6 31 5 30.1 5 28.5z"/><path d="M6.2 12.4l12 9.3c1.1.9 2.5.9 3.6 0l12-9.3"/>' },
  { id: 'social', name: 'Social post', like: 'a social post', example: 'insta caption for my bakery new croissants',
    icon: '<path d="M8.5 5.5h23C33.5 5.5 35 7 35 9v15.5c0 2-1.5 3.5-3.5 3.5H20.5L13 34.5V28H8.5C6.5 28 5 26.5 5 24.5V9c0-2 1.5-3.5 3.5-3.5z"/><path class="s" d="M20 23.5s-6.7-3.6-6.7-7.9c0-2.1 1.5-3.5 3.4-3.5 1.5 0 2.7.8 3.3 2.2.6-1.4 1.8-2.2 3.3-2.2 1.9 0 3.4 1.4 3.4 3.5 0 4.3-6.7 7.9-6.7 7.9z"/>' },
  { id: 'image', name: 'Image', like: 'an image', example: 'make a picture of a cat riding a bike in paris',
    icon: '<path d="M7.5 7.5h25c1.5 0 2.5 1 2.5 2.5v20c0 1.5-1 2.5-2.5 2.5h-25C6 32.5 5 31.5 5 30V10c0-1.5 1-2.5 2.5-2.5z"/><circle class="s" cx="13.5" cy="15" r="3.2"/><path d="M5.5 29l9.2-8 6 5 6.3-8 7.8 8.5"/>' },
  { id: 'video', name: 'AI video', like: 'an AI video', example: 'a samurai walking in the rain at night for kling',
    icon: '<path d="M6 15h28v15.5c0 1.5-1 2.5-2.5 2.5h-23C7 33 6 32 6 30.5z"/><path class="s" d="M5.5 10.2L32 5.6l1 5.6L6 15z"/><path d="M13 9l3.2 4.3M21 7.6l3.2 4.4M17.5 20v8l7-4z"/>' },
  { id: 'plan', name: 'Plan', like: 'a plan', example: '5 day trip to japan for me and my wife under $2000',
    icon: '<path d="M6 11.5C6 10 7 9 8.5 9h23c1.5 0 2.5 1 2.5 2.5v19c0 1.5-1 2.5-2.5 2.5h-23C7 33 6 32 6 30.5z"/><path class="s" d="M6 16.5v-5C6 10 7 9 8.5 9h23c1.5 0 2.5 1 2.5 2.5v5z"/><path d="M13.5 5.5v6M26.5 5.5v6M14 24.5l4.2 4 8-7.8"/>' },
  { id: 'learn', name: 'Learn', like: 'something to learn', example: 'how does the stock market work im a total beginner',
    icon: '<path class="s" d="M20 12.2c-3.2-2.9-7.7-4-15-4v20.6c7.3 0 11.8 1.1 15 4 3.2-2.9 7.7-4 15-4V8.2c-7.3 0-11.8 1.1-15 4z"/><path d="M20 12.2v20.6"/>' },
  { id: 'write', name: 'Write', like: 'a piece of writing', example: 'speech for my best friends wedding make it funny',
    icon: '<path class="s" d="M6.5 33l1.9-8L26 7.4c1.3-1.3 3.1-1.3 4.4 0l1.7 1.7c1.3 1.3 1.3 3.1 0 4.4L14.5 31z"/><path d="M22.7 10.7l6.1 6.1M21.5 33.5H34"/>' },
  { id: 'job', name: 'CV or job', like: 'a CV or job request', example: 'cover letter for a nurse job ive never done one',
    icon: '<path class="s" d="M5 15.5C5 14 6 13 7.5 13h25c1.5 0 2.5 1 2.5 2.5V30c0 1.5-1 2.5-2.5 2.5h-25C6 32.5 5 31.5 5 30z"/><path d="M14.5 13v-3c0-1.5 1-2.5 2.5-2.5h6c1.5 0 2.5 1 2.5 2.5v3M5 20.5c9 4.7 21 4.7 30 0"/>' },
  { id: 'ideas', name: 'Ideas', like: 'a list of ideas', example: 'gift ideas for my dad he has everything',
    icon: '<path class="s" d="M14.7 25.5C11.5 23.6 9.7 20.6 9.7 17 9.7 11.2 14.3 6.7 20 6.7S30.3 11.2 30.3 17c0 3.6-1.8 6.6-5 8.5v3H14.7z"/><path d="M15.5 33.3h9M17 18l3 2.5 3-2.5"/>' },
  { id: 'decide', name: 'Decide', like: 'a decision', example: 'should i quit my job and start a business',
    icon: '<path d="M20 5v30M14.5 35h11"/><path class="s" d="M10 8.5h18l5 4.3-5 4.3H10z"/><path class="b" d="M30 20.5H12l-5 4.3 5 4.3h18z"/>' },
  { id: 'summary', name: 'Summary', like: 'a summary', example: 'tldr this for my boss 5 bullet points',
    icon: '<path d="M10 5.5h13.5L31 13v21.5H10C8.8 34.5 8 33.7 8 32.5v-25c0-1.2.8-2 2-2z"/><path class="s" d="M23.5 5.5V13H31z"/><path d="M13.5 19.5h12M13.5 24.5h9M13.5 29.5h4.5"/>' },
  { id: 'research', name: 'Compare', like: 'a comparison', example: 'best laptop for college under 600 dollars',
    icon: '<path d="M20 6v28M13.5 34h13M8.5 11.5C13 11.5 16 9.5 20 9.5s7 2 11.5 2"/><path class="s" d="M3.5 23l5-11.5 5 11.5c0 2.6-2.2 4.3-5 4.3S3.5 25.6 3.5 23zM26.5 23l5-11.5 5 11.5c0 2.6-2.2 4.3-5 4.3s-5-1.7-5-4.3z"/>' },
  { id: 'script', name: 'Video script', like: 'a video script', example: 'script for a 30 sec reel about why cats purr',
    icon: '<path d="M8 8.5h24c1.7 0 3 1.3 3 3v17c0 1.7-1.3 3-3 3H8c-1.7 0-3-1.3-3-3v-17c0-1.7 1.3-3 3-3z"/><path class="s" d="M16.5 14.7v10.6l9-5.3z"/>' },
  { id: 'codefix', name: 'Fix code', like: 'a code problem', example: 'my website button doesnt work when i click it',
    icon: '<path d="M14.5 13.5c0-3.2 2.3-5.5 5.5-5.5s5.5 2.3 5.5 5.5M12.5 18.5L7 15M12 24H5.5M13.5 29L8.5 33M27.5 18.5L33 15M28 24h6.5M26.5 29l5 4"/><path class="s" d="M20 13.5c5 0 8 3.7 8 9.5s-3 10.5-8 10.5S12 28.8 12 23s3-9.5 8-9.5z"/><path d="M20 14v19"/>' },
  { id: 'codebuild', name: 'App or site', like: 'an app or website', example: 'make me a website for my dog walking business',
    icon: '<path d="M7.5 7h25C34 7 35 8 35 9.5v21c0 1.5-1 2.5-2.5 2.5h-25C6 33 5 32 5 30.5v-21C5 8 6 7 7.5 7z"/><path class="s" d="M5 14.5v-5C5 8 6 7 7.5 7h25C34 7 35 8 35 9.5v5z"/><path d="M15.5 19.7L11.5 24l4 4.3M24.5 19.7l4 4.3-4 4.3"/>' },
  { id: 'sheet', name: 'Spreadsheet', like: 'a spreadsheet question', example: 'excel formula to add only numbers above 100',
    icon: '<path d="M7.5 7.5h25c1.5 0 2.5 1 2.5 2.5v20c0 1.5-1 2.5-2.5 2.5h-25C6 32.5 5 31.5 5 30V10c0-1.5 1-2.5 2.5-2.5z"/><path class="s" d="M15 15.8h10v8.4H15z"/><path d="M5 15.8h30M5 24.2h30M15 7.5v25M25 7.5v25"/>' },
  { id: 'general', name: 'Other', like: 'something else', example: 'how to get rid of ants in kitchen',
    icon: '<path d="M4.5 25.5c2.5-11 7.5-16.5 10-13.5 2.7 3.3-5.5 16-2 17.5 3.7 1.6 7.5-18 11.5-16.5 3.6 1.4-4 14.5-.6 16 3.2 1.4 5.6-10.5 8.8-9.7 2.7.7-1.2 6.8 3.3 6.2"/><circle class="s" cx="31.5" cy="9.5" r="3"/>' },
];

const svg = (body, box = 24) => `<svg viewBox="0 0 ${box} ${box}" aria-hidden="true" focusable="false">${body}</svg>`;
export const typeIcon = (t) => svg(t.icon, 40);
