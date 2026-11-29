import { groupRule, seedValue } from './modifierRules';
import { isFoodItem, nonePreselect } from './noneOption';

// Square's presets, filled into a cart line that is missing a required choice
// (issue #370). Square stays the only place a rule or a default is set; this
// only carries the default the register would already have picked.
//
// A line is judged by option id, the same way verifyOrderPricing judges it, so
// a legacy line that stores no group names is not mistaken for an incomplete
// one. Nothing is ever removed and no existing pick is overwritten.

const isPickable = (option) => !!option && !option.sold_out && option.hidden_online !== true;

// A chosen option's own follow-ups (Lite / Reg / Extra, flavor, ice) carry their
// Square defaults too, so the line matches what the register would ring.
function defaultChildPicks(option) {
  const picks = [];
  for (const list of option?.child_modifier_lists || []) {
    const seed = seedValue(list);
    for (const child of Array.isArray(seed) ? seed : seed ? [seed] : []) {
      if (!isPickable(child)) continue;
      picks.push({ id: child.id, name: child.name, price: Number(child.price) || 0, group: list.name, parentId: option.id });
      picks.push(...defaultChildPicks(child));
    }
  }
  return picks;
}

// The first required group this line does not satisfy, or null. Used by the bag
// to ask for a choice that Square has no default for.
export function missingRequiredChoice(line) {
  const groups = line?.modifiers || [];
  if (!Array.isArray(groups) || groups.length === 0) return null;
  const ids = new Set((line.selectedModifiers || []).map((m) => m?.id).filter(Boolean));
  for (const group of groups) {
    const { min } = groupRule(group);
    if (min <= 0) continue;
    const picked = (group.modifiers || []).filter((option) => ids.has(option.id)).length;
    if (picked < min) return { group, missing: min - picked };
  }
  return null;
}

// This line with Square's defaults filled into any required group it is short
// on. Returns the same object untouched when nothing is missing.
export function fillRequiredDefaults(line) {
  const groups = line?.modifiers || [];
  if (!Array.isArray(groups) || groups.length === 0) return line;
  const selected = [...(line.selectedModifiers || [])];
  const ids = new Set(selected.map((m) => m?.id).filter(Boolean));
  const added = [];
  for (const group of groups) {
    const { min, max } = groupRule(group);
    if (min <= 0) continue;
    let count = (group.modifiers || []).filter((option) => ids.has(option.id)).length;
    if (count >= min) continue;
    const seed = nonePreselect(group, seedValue(group), isFoodItem(line));
    const picks = (Array.isArray(seed) ? seed : seed ? [seed] : []).filter(isPickable);
    for (const option of picks) {
      if (count >= min) break;
      if (max != null && count >= max) break;
      if (ids.has(option.id)) continue;
      added.push({ id: option.id, name: option.name, price: Number(option.price) || 0, group: group.name });
      ids.add(option.id);
      count += 1;
      for (const child of defaultChildPicks(option)) {
        if (ids.has(child.id)) continue;
        added.push(child);
        ids.add(child.id);
      }
    }
  }
  if (added.length === 0) return line;
  const extra = added.reduce((sum, m) => sum + (Number(m.price) || 0), 0);
  const price = Math.round(((Number(line.price) || 0) + extra) * 100) / 100;
  return { ...line, selectedModifiers: [...selected, ...added], price };
}