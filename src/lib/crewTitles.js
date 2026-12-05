// The crew's own titles, shown beside their first name wherever the crew is
// displayed ("On the floor right now" band, status bar, order page header).
// Matched on the letters of the first name only, so a spelling variant of the
// same person still lands.
const TITLES = {
  wesley: 'Flavorista™',
  caitlin: 'Burgerista™',
  caitlyn: 'Burgerista™',
  catlin: 'Burgerista™',
  catlyn: 'Burgerista™',
  catlyin: 'Burgerista™',
  kaitlin: 'Burgerista™',
  kaitlyn: 'Burgerista™',
  shelvie: 'Shakerista™',
  jessica: 'Burgerista™',
  brittany: 'Flavorista™',
  emily: 'Shakerista™',
};

export function crewTitle(firstName) {
  const key = String(firstName || '').toLowerCase().replace(/[^a-z]/g, '');
  return TITLES[key] || '';
}

// "Shelvie Shakerista™" — just the name when they have no title.
export function crewDisplayName(firstName) {
  const name = String(firstName || '').trim();
  const title = crewTitle(name);
  return title ? `${name} ${title}` : name;
}