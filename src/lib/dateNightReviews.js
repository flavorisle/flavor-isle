// The three reviews shown on Date Night for Two (issue #358). None of them are
// in EXTERNAL_REVIEWS (the /reviews and home page set) or in the Review entity,
// so this page never repeats a review the rest of the site already renders.
//
// Only what the owner supplied is stored. `quote` is the guest's own wording
// and is the only thing that makes a review showable: a review whose wording
// has not been supplied is left off the page entirely until it is, and nothing
// stands in for it. `highlight` is kept as a note of which dish the guest
// mentioned; it is never displayed.
const GOOGLE_LISTING = 'https://maps.google.com/?q=103+N+Main+St+Smiths+Grove+KY+42171';

export const DATE_NIGHT_REVIEWS = [
  {
    name: 'KO',
    highlight: 'apple pie shake',
    quote: '',
    date: '',
    source: 'Google',
    url: GOOGLE_LISTING,
  },
  {
    name: 'Douglas',
    highlight: 'fresh ground beef',
    quote: '',
    date: '',
    source: 'Google',
    url: GOOGLE_LISTING,
  },
  {
    name: 'Kyle Bessette',
    highlight: '',
    quote: '',
    date: '',
    source: 'Google',
    url: GOOGLE_LISTING,
  },
];