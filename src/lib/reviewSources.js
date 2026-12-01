// The platforms a review can come from, and where to read it there. One entry
// per platform so every review card on the site shows the same mark and links
// to the same place. These are Flavor Isle's own listing pages, the ones the
// rest of the site already links to; a review that carries its own permalink
// passes it as `url` and that wins.
export const REVIEW_PLATFORMS = {
  google: {
    label: 'Google',
    url: 'https://maps.google.com/?q=103+N+Main+St+Smiths+Grove+KY+42171',
    badge: 'G',
    badgeClass: 'bg-[#4285F4] text-white',
  },
  yelp: {
    label: 'Yelp',
    url: 'https://www.yelp.com/biz/flavor-isle-smiths-grove',
    badge: 'Y',
    badgeClass: 'bg-[#D32323] text-white',
  },
  tripadvisor: {
    label: 'Tripadvisor',
    url: 'https://www.tripadvisor.com/Restaurant_Review-g39867-d942916-Reviews-Flavor_Isle-Smiths_Grove_Kentucky.html',
    badge: 'TA',
    badgeClass: 'bg-[#00AA6C] text-white',
  },
  facebook: {
    label: 'Facebook',
    url: 'https://facebook.com/flavorisle',
    badge: 'f',
    badgeClass: 'bg-[#1877F2] text-white',
  },
};

// A review's source, or null when it was left on our own site.
export function reviewSource(source) {
  const key = String(source || '').toLowerCase();
  if (key.includes('google')) return REVIEW_PLATFORMS.google;
  if (key.includes('yelp')) return REVIEW_PLATFORMS.yelp;
  if (key.includes('trip')) return REVIEW_PLATFORMS.tripadvisor;
  if (key.includes('facebook')) return REVIEW_PLATFORMS.facebook;
  return null;
}