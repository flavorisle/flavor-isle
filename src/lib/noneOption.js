// Issue #364 — the "nothing else on it" options.
//
// An option whose WHOLE name is one of these clears its entire multi-select
// group in a single tap, exactly as NO SAUCE has always cleared the sauce
// group, and picking any real option afterwards knocks it back off. One list,
// one rule: every multi-select surface calls isNoneOption, so the behaviour
// cannot drift between the bag, the product page, the quick-add sheet or a
// combo box.
//
// Matching is on the whole name only (case- and whitespace-insensitive, with a
// non-breaking space treated as a space): "No Toppings" and "NO TOPPINGS" both
// match, while "Pickles", "No Toppings, Extra Pickles" or "Chipotle Ranch"
// never do — a real topping that merely contains the word "no" is untouched.
import { groupRule } from './modifierRules';

const NONE_OPTION_NAMES = new Set([
  'no sauce',
  'no toppings',
  'plain',
  'none',
  'no cheese',
  'no added flavors',
  'no flavor added',
  'no extra candy',
  'no extra dipping sauce',
  'no dipping sauce',
]);

const normalizeName = (name) => String(name ?? '')
  .replace(/\u00a0/g, ' ')
  .toLowerCase()
  .replace(/\s+/g, ' ')
  .trim();

export function isNoneOption(name) {
  return NONE_OPTION_NAMES.has(normalizeName(name));
}

// Issue #372 — the none tile is the state a food item opens in.
//
// isFoodItem reads the item's own catalog fields: a shake, float, sundae,
// dessert, candy or sweet is not food, everything else is (burgers,
// sandwiches, melts, chicken, sides, breakfast). nonePreselect then opens an
// optional multi-select group on its none tile, so a food item never asks a
// question with an obvious answer: NO SAUCE is already on, and picking a real
// sauce knocks it back off through the same isNoneOption rule above.
//
// A group Square requires (min > 0) is never touched, and neither is a group
// that already opened on a Square default — those keep asking exactly as before.
export function isFoodItem(item) {
  if (!item) return true;
  if (item.category === 'Shakes') return false;
  const fields = `${item.category || ''} ${item.square_category || ''}`;
  return !/shake|float|sundae|dessert|sweet|candy|ice cream|whirl|bliss|banana split|cone/i.test(fields);
}

export function nonePreselect(group, seeded, isFood) {
  const empty = seeded == null || (Array.isArray(seeded) && seeded.length === 0);
  if (!isFood || !empty) return seeded;
  const { multiple, min } = groupRule(group);
  if (!multiple || min !== 0) return seeded;
  const none = (group?.modifiers || []).find((mod) => !mod.sold_out && isNoneOption(mod.name));
  return none ? [none] : seeded;
}