import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Plus, X, Check, Sparkles, Clock } from 'lucide-react';
import { buildFullDeluxeLabel } from '@/lib/deluxeLabel';
import { useCart } from '@/context/CartContext';
import { isHappyHourItem, getHappyHourItemPrice, getHappyHourConfig } from '@/lib/happyHour';
import { isDeluxeEnabled, getDeluxePresetsForItem, isDeluxePresetActive, applyDeluxePreset } from '@/lib/deluxeConfig';
import { trackViewItem, foodItemToGa4 } from '@/lib/ga4Ecommerce';
import ShareItemButton from './ShareItemButton';
import NestedModifierLists, { flattenModifierWithNested, nestedSelectionsExtra } from './NestedModifierLists';
import ModifierTile from './ModifierTile';
import PlainOptionPills from './PlainOptionPills';
import { groupHeading, isPlainOption } from '@/lib/plainOption';
import { getModifierPhoto, refreshModifierPhotos } from '@/lib/modifierPhotos';
import { supportsLevels, modifierLevelOptions, levelFromNested, withModifierLevel } from '@/lib/modifierLevels';
import AllergyNote, { isShakeItem } from './AllergyNote';
import ShakeAllergyCheckbox from './ShakeAllergyCheckbox';
import FlavorAmountLegend from './FlavorAmountLegend';
import ShakeFlavorControl from './ShakeFlavorControl';
import { applyModifierOverrides } from '@/lib/modifierOverrides';
import { seedValue, ruleBadge, atMax, firstUnsatisfied } from '@/lib/modifierRules';
import { isNoneOption, isFoodItem, nonePreselect } from '@/lib/noneOption';
import ClassicDrinkIceSize from './ClassicDrinkIceSize';
import { getIceContext, iceLevelFor, iceOption, withIceSelection, ICE_LIST_ID } from './classicDrinkIce';
import { isSaltQuestionItem, saltNoteText } from '@/lib/sideSalt';
import SideSaltChoice from '@/components/SideSaltChoice';
import { restorePanelSelection } from '@/lib/restorePanelSelection';

export default function ModifierModal({ item, onClose, onConfirm, autoCombo, optionFilter, preset, confirmLabel, initialCartItem }) {
  const { menuSetting } = useCart();
  // Issue #324 — admin-added modifier photos live on this record, so they apply
  // on the next render without a rebuild.
  refreshModifierPhotos(menuSetting);

  // Admin modifier controls (Menu Manager → Modifiers) applied to the parent
  // groups and their nested child lists before anything renders or prices, so
  // the modal always matches what the admin set — hidden options are gone,
  // sold-out ones can't be picked, and overridden prices are shown and charged.
  const allGroups = applyModifierOverrides(item.modifiers, menuSetting?.modifier_overrides);
  // An optional optionFilter trims the groups to what a caller offers (used by
  // the family bundle, where some catalog options are not offered at all).
  const groups = optionFilter
    ? allGroups
      .map((group) => ({ ...group, modifiers: (group.modifiers || []).filter((mod) => optionFilter(group, mod)) }))
      .filter((group) => group.modifiers.length > 0)
    : allGroups;
  const hasModifiers = groups.length > 0;
  const effectiveItem = { ...item, modifiers: groups };
  // The Lite / Reg / Ex strip is only drawn on options whose Square child list
  // defines those amounts — the legend is shown only when one is on screen.
  const anyLevels = groups.some((g) => (g.modifiers || []).some((m) => supportsLevels(m)));
  const soldOut = item.is_available === false;

  // Options a caller wants pre-selected (the bundle's approved defaults).
  const presetOptionIds = new Set(preset?.selectionIds || []);

  // Initialize selections from Square: a single-choice group opens on the
  // option Square marks default, a multi-choice group opens with every default
  // ticked. The synthetic Size group keeps the first available size.
  const initSelections = () => {
    if (!hasModifiers) return {};
    const base = groups.reduce((acc, group) => {
      acc[group.name] = nonePreselect(group, seedValue(group), isFoodItem(item));
      return acc;
    }, {});
    if (presetOptionIds.size > 0) {
      for (const group of groups) {
        const presetOptions = (group.modifiers || []).filter(m => presetOptionIds.has(m.id) && !m.sold_out);
        if (presetOptions.length === 0) continue;
        base[group.name] = group.selection_type === 'MULTIPLE' ? presetOptions : presetOptions[0];
      }
    }
    return base;
  };

  // Nested selections a caller wants pre-selected, keyed by parent option id.
  const initNested = () => {
    const wanted = preset?.nested;
    if (!wanted) return {};
    const out = {};
    for (const group of groups) {
      for (const mod of (group.modifiers || [])) {
        const picks = wanted[mod.id];
        if (!picks) continue;
        const chosen = {};
        for (const [listName, optionId] of Object.entries(picks)) {
          const list = (mod.child_modifier_lists || []).find(l => l.name === listName);
          const option = list?.modifiers?.find(m => m.id === optionId && !m.sold_out);
          if (option) chosen[listName] = option;
        }
        if (Object.keys(chosen).length > 0) out[mod.id] = chosen;
      }
    }
    return out;
  };

  // A bag line opened from the cart reopens with its own choices in place, so
  // a wrong topping is unselected there instead of the line being deleted.
  const restored = initialCartItem ? restorePanelSelection(groups, initialCartItem) : null;

  const [selections, setSelections] = useState(() => restored ? restored.selections : initSelections());
  const [nestedSelections, setNestedSelections] = useState(() => restored?.nested || initNested());
  const iceContext = getIceContext(groups);
  const soda = iceContext && selections[iceContext.sodaGroup.name];
  const iceLevel = iceLevelFor(soda, nestedSelections);
  const selectIceSize = (mod, level) => {
    setSelections(prev => ({ ...prev, [iceContext.sizeGroup.name]: mod }));
    const chosenSoda = soda || iceContext.sodaGroup.modifiers.find(m => !m.sold_out);
    if (chosenSoda && (soda || level !== 'regular') && iceOption(chosenSoda, level)) {
      if (!soda) setSelections(prev => ({ ...prev, [iceContext.sodaGroup.name]: chosenSoda }));
      setNestedSelections(prev => withIceSelection(prev, chosenSoda, level));
    }
  };

  // Milkshakes only: the customer can flag that THIS shake has an allergy and
  // say what it is. The note rides on the shake's own cart line so the kitchen
  // ticket names the shake that's allergic rather than the whole order.
  const shakeItem = isShakeItem(item);
  const [coreLevel, setCoreLevel] = useState(initialCartItem?.flavorLevel || null);
  const [allergy, setAllergy] = useState(() => ({
    flag: !!initialCartItem?.allergyNote,
    note: initialCartItem?.allergyNote || '',
  }));
  const [allergyError, setAllergyError] = useState('');

  const [sideSalt, setSideSalt] = useState(() => {
    const note = initialCartItem?.saltNote || '';
    if (!note) return null;
    return /no salt/i.test(note) ? 'no' : 'yes';
  });
  const needsSalt = isSaltQuestionItem(item);

  // Happy Hour pricing — eligible items show a struck-through base price and
  // discounted total so the modal matches what the cart will actually charge.
  const isHappyHour = isHappyHourItem(item, menuSetting);
  const happyHourPrice = isHappyHour ? getHappyHourItemPrice(item, menuSetting) : null;
  const hhConfig = isHappyHour ? getHappyHourConfig(menuSetting) : null;
  const hhPct = hhConfig ? (hhConfig.discount_percent || 0) / 100 : 0;

  useEffect(() => {
    trackViewItem(foodItemToGa4(item), { value: item.price });
  }, [item]);

  // Deluxe presets — one-tap shortcuts that each select a fixed set of toppings.
  const deluxePresets = isDeluxeEnabled() ? getDeluxePresetsForItem(item) : [];

  const toggleDeluxe = (preset) => {
    setSelections((prev) => applyDeluxePreset(prev, preset, !isDeluxePresetActive(prev, preset)));
  };

  const toggleSingle = (groupName, mod) => {
    if (iceContext && groupName === iceContext.sodaGroup.name && soda?.id !== mod.id) {
      setNestedSelections(prev => withIceSelection(prev, mod, iceLevelFor(soda, prev)));
    }
    setSelections(prev => ({
      ...prev,
      // Size is required — tapping the selected size keeps it instead of clearing it.
      [groupName]: prev[groupName]?.id === mod.id ? (groupName === 'Size' ? mod : null) : mod,
    }));
  };

  // Multi-select groups (issue #364): NO TOPPINGS / NO SAUCE / PLAIN clear the
  // whole group in one tap, and a real topping knocks any none option off. The
  // shared isNoneOption list is the only place that rule lives.
  const toggleMultiple = (groupName, mod) => {
    const current = selections[groupName] || [];
    // Taking an option off is always allowed; a selected none option just clears.
    if (current.some(m => m.id === mod.id)) {
      setSelections(prev => ({
        ...prev,
        [groupName]: (prev[groupName] || []).filter(m => m.id !== mod.id),
      }));
      return;
    }
    const none = isNoneOption(mod.name);
    // Square's maximum: once the group holds as many picks as Square allows,
    // one more tap cannot add another. A none option replaces instead of adding,
    // so it is never blocked by the cap.
    if (!none) {
      const group = groups.find(g => g.name === groupName);
      if (group && atMax(group, current)) return;
    }
    const next = none ? [mod] : [...current.filter(m => !isNoneOption(m.name)), mod];
    // Whatever this tap cleared loses its Lite/Regular/Extra state too, so no
    // orphaned nested choice lingers under an option that is no longer picked.
    const droppedIds = current.filter(m => !next.some(n => n.id === m.id)).map(m => m.id);
    setSelections(prev => ({ ...prev, [groupName]: next }));
    if (droppedIds.length) {
      setNestedSelections(prev => {
        const out = { ...prev };
        for (const id of droppedIds) delete out[id];
        return out;
      });
    }
  };

  // Flatten the current selections into the same shape used by the cart so the
  // Deluxe label can update live as the customer toggles toppings.
  const liveModifiers = [];
  for (const [groupName, sel] of Object.entries(selections)) {
    if (!sel) continue;
    if (Array.isArray(sel)) {
      sel.forEach((m) => {
        liveModifiers.push(...flattenModifierWithNested(m, groupName, nestedSelections[m.id]).filter(x => !x.silent));
      });
    } else {
      liveModifiers.push(...flattenModifierWithNested(sel, groupName, nestedSelections[sel.id]).filter(x => !x.silent));
    }
  }
  const silentSets = deluxePresets.map(p => new Set((p.silentToppings || []).map(t => t.toLowerCase())));
  const labelPresets = deluxePresets.map((p, i) => {
    const trackedMods = (p.modifiers || []).filter(m => !silentSets[i].has((m.name || '').toLowerCase()));
    return {
      name: p.name,
      trackedToppings: trackedMods.map(m => m.name),
      allToppings: p.toppings,
      trackedModifierIds: trackedMods.map(m => m.id),
      allModifierIds: (p.modifiers || []).map(m => m.id),
    };
  });
  const { label: deluxeLabel, allToppings: deluxeAllToppings } = isDeluxeEnabled()
    ? buildFullDeluxeLabel(liveModifiers, labelPresets, item)
    : { label: null, allToppings: [] };

  const nestedExtraCost = Object.values(selections).flatMap(sel => sel ? (Array.isArray(sel) ? sel : [sel]) : [])
    .reduce((sum, mod) => sum + nestedSelectionsExtra(nestedSelections[mod.id]), 0);
  const extraCost = Object.values(selections).reduce((sum, sel) => {
    if (!sel) return sum;
    if (Array.isArray(sel)) return sum + sel.reduce((s, m) => s + (m.price || 0), 0);
    return sum + (sel.price || 0);
  }, 0) + nestedExtraCost;

  // Total shown in the footer — reflects the Happy Hour discount so it matches
  // what the cart will actually charge.
  const itemTotal = isHappyHour ? (item.price + extraCost) * (1 - hhPct) : item.price + extraCost;
  const footerTotal = itemTotal;

  // Square's rules: the first group still short of its minimum keeps the add
  // button shut and says how many picks are missing.
  const pendingRule = firstUnsatisfied(groups, selections);

  // Issue #324 — every option in every food group is a tile, photo or not.
  // The tile's Lite / Reg / Ex strip lands on the same selection the old pill
  // used, so the price, the cart and the kitchen ticket are unchanged. Only a
  // drink size picker keeps its own control.
  //
  // Only an option that carries its own Lite / Extra child list gets the
  // strip — a cup size or a plain topping has no such list, so no strip shows
  // and no level is recorded for it.
  const levelsApply = (mod) => modifierLevelOptions(mod);

  // A tile's Lite / Reg / Ex lands on the very selection the pill used, so the
  // price, the cart and the kitchen ticket are untouched: Reg selects the
  // option with no level, Lite/Extra add the option's own child-list level.
  // An already-active segment tapped again clears the option back to null.
  const selectTileLevel = (group, mod, next) => {
    const isMultiple = group.selection_type === 'MULTIPLE';
    const current = isMultiple
      ? (selections[group.name] || []).some((m) => m.id === mod.id)
      : selections[group.name]?.id === mod.id;

    if (next == null) {
      if (current) {
        if (isMultiple) toggleMultiple(group.name, mod);
        else toggleSingle(group.name, mod);
      }
      setNestedSelections((prev) => {
        if (!prev[mod.id]) return prev;
        const copy = { ...prev };
        delete copy[mod.id];
        return copy;
      });
      return;
    }

    if (!current) {
      if (isMultiple) toggleMultiple(group.name, mod);
      else toggleSingle(group.name, mod);
    }
    setNestedSelections((prev) => ({
      ...prev,
      [mod.id]: withModifierLevel(mod, prev[mod.id], next),
    }));
  };

  // A tile option's current level, so the strip reflects the live selection.
  const tileState = (group, mod) => {
    const isMultiple = group.selection_type === 'MULTIPLE';
    const isSelected = isMultiple
      ? (selections[group.name] || []).some((m) => m.id === mod.id)
      : selections[group.name]?.id === mod.id;
    if (!isSelected) return null;
    return levelFromNested(nestedSelections[mod.id]) || 'reg';
  };

  const handleConfirm = () => {
    if (needsSalt && !sideSalt) return;
    if (pendingRule) return;
    // Flagged allergy with no explanation — the kitchen would get the alert with
    // nothing to act on, so ask for the details first.
    if (shakeItem && allergy.flag && !allergy.note.trim()) {
      setAllergyError('Tell us what the allergy is.');
      return;
    }
    const selectedMods = [];
    for (const [groupName, sel] of Object.entries(selections)) {
      if (!sel) continue;
      if (Array.isArray(sel)) {
        sel.forEach(m => {
          selectedMods.push(...flattenModifierWithNested(m, groupName, nestedSelections[m.id]));
        });
      } else {
        selectedMods.push(...flattenModifierWithNested(sel, groupName, nestedSelections[sel.id]));
      }
    }
    const { label, allToppings } = isDeluxeEnabled()
      ? buildFullDeluxeLabel(selectedMods.filter(m => !m.silent), labelPresets, item)
      : { label: null, allToppings: [] };
    onConfirm(selectedMods, extraCost, label, allToppings, [], shakeItem && allergy.flag ? allergy.note.trim() : '', coreLevel, needsSalt ? sideSalt : null);
  };

  return createPortal(
    <div className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-sm">
      <div className="bg-white rounded-t-3xl sm:rounded-3xl shadow-float-lg w-full sm:max-w-md h-[85dvh] sm:h-auto sm:max-h-[85dvh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-start justify-between p-5 border-b border-border flex-shrink-0">
          <div className="flex-1 mr-4">
            <h3 className="font-heading text-xl text-obsidian-roast">{item.name}</h3>
            {item.description && (
              <p className="text-sm text-muted-foreground mt-1 leading-relaxed">{item.description}</p>
            )}
            {isHappyHour && (
              <div className="mt-2 inline-flex items-center gap-1.5 bg-midnight-cherry text-white text-xs font-heading px-3 py-1 rounded-full">
                <Clock size={12} /> Happy Hour · Online
              </div>
            )}
            {isHappyHour && happyHourPrice !== null && (
              <div className="mt-2 flex items-baseline gap-2">
                <span className="text-sm text-muted-foreground line-through">${item.price.toFixed(2)}</span>
                <span className="font-heading text-lg text-midnight-cherry">${happyHourPrice.toFixed(2)}</span>
              </div>
            )}
            {deluxeLabel && (
              <div className="mt-2 inline-flex items-center gap-1.5 bg-midnight-cherry/10 text-midnight-cherry text-xs font-heading px-3 py-1 rounded-full">
                <Sparkles size={12} />
                {deluxeLabel}
              </div>
            )}
          </div>
          <div className="flex items-center gap-2 flex-shrink-0">
            <ShareItemButton itemId={item.id} variant="pill" ariaLabel={`Share ${item.name}`} />
            <button onClick={onClose} className="tap-44 flex items-center justify-center hover:bg-muted rounded-full transition-colors flex-shrink-0">
              <X size={20} />
            </button>
          </div>
        </div>

        {/* Modifier Groups */}
        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-5 space-y-6">
          {shakeItem && <ShakeFlavorControl item={effectiveItem} level={coreLevel} onChange={setCoreLevel} />}
          {/* Flavor pills show − / + zones — say what they do whenever any
              flavor group is on screen. */}
          {anyLevels && <FlavorAmountLegend align="left" />}
          {deluxePresets.length > 0 && deluxePresets.map((preset) => {
            const active = isDeluxePresetActive(selections, preset);
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => toggleDeluxe(preset)}
                className={`w-full flex items-center justify-between px-4 py-3 rounded-2xl border-2 transition-all ${
                  active
                    ? 'border-midnight-cherry bg-midnight-cherry text-white'
                    : 'border-midnight-cherry/40 bg-midnight-cherry/5 text-midnight-cherry hover:bg-midnight-cherry/10'
                }`}
              >
                <span className="flex items-center gap-2 font-heading text-sm">
                  <Sparkles size={16} />
                  Make it {preset.name}
                </span>
                <span className="flex items-center gap-2 text-xs font-body">
                  {preset.modifiers.map((m) => m.name).join(', ')}
                  <span className={`w-5 h-5 flex items-center justify-center rounded-full border-2 ${active ? 'bg-white border-white' : 'border-midnight-cherry'}`}>
                    {active && <Check size={12} className="text-midnight-cherry" />}
                  </span>
                </span>
              </button>
            );
          })}

          {hasModifiers ? (
            groups.map(group => (
              <div key={group.name}>
                <div className="flex items-center justify-between mb-3">
                  <h4 className="font-heading text-sm uppercase tracking-widest text-obsidian-roast">{groupHeading(group)}</h4>
                  <span className="text-xs text-muted-foreground bg-muted px-2 py-0.5 rounded-full">
                    {ruleBadge(group)}
                  </span>
                </div>
                {/* Removals — "No cheese", "No sauce", "No toppings", the bread
                    "None" — read as compact pills above the tiles, so a photo
                    cell is never spent on taking something off. One tap selects,
                    a second tap clears. A drink size picker keeps its own
                    control, since picking a size is not a modifier amount. */}
                <PlainOptionPills
                  options={group.modifiers.filter((mod) => isPlainOption(mod.name))}
                  group={group}
                  isSelected={(mod) => (group.selection_type === 'MULTIPLE'
                    ? (selections[group.name] || []).some((m) => m.id === mod.id)
                    : selections[group.name]?.id === mod.id)}
                  onToggle={(mod) => (group.selection_type === 'MULTIPLE' ? toggleMultiple(group.name, mod) : toggleSingle(group.name, mod))}
                />
                <div className="grid" style={{ gridTemplateColumns: 'repeat(3, minmax(0, 120px))', gap: '6px', justifyContent: 'center' }}>
                  {group.modifiers.filter((mod) => !isPlainOption(mod.name)).map((mod) => {
                    if (iceContext && group.name === iceContext.sizeGroup.name) {
                      return (
                        <ClassicDrinkIceSize
                          key={mod.id}
                          mod={mod}
                          selected={selections[group.name]?.id === mod.id}
                          level={iceLevel}
                          onSelect={selectIceSize}
                        />
                      );
                    }
                    return (
                      <ModifierTile
                        key={mod.id}
                        name={mod.name}
                        price={mod.price}
                        photo={getModifierPhoto(mod.name)}
                        state={tileState(group, mod)}
                        levels={levelsApply(mod)}
                        disabled={mod.sold_out}
                        onSelect={(next) => selectTileLevel(group, mod, next)}
                      />
                    );
                  })}
                </div>
                {/* Nested modifier lists for selected modifiers with children */}
                {group.modifiers.filter(mod => {
                  const isMultiple = group.selection_type === 'MULTIPLE';
                  const isSelected = isMultiple
                    ? (selections[group.name] || []).some(m => m.id === mod.id)
                    : selections[group.name]?.id === mod.id;
                  return isSelected && mod.child_modifier_lists?.length > 0;
                }).map(mod => (
                  <NestedModifierLists
                    key={mod.id}
                    parentMod={mod}
                    nestedSelections={nestedSelections[mod.id] || {}}
                    hiddenListId={iceContext && group.name === iceContext.sodaGroup.name ? ICE_LIST_ID : undefined}
                    onChange={(newNested) => setNestedSelections(prev => ({ ...prev, [mod.id]: newNested }))}
                  />
                ))}
              </div>
            ))
          ) : needsSalt ? null : (
            <p className="text-sm text-muted-foreground text-center py-4">No customizations available.</p>
          )}
        </div>

        {/* Footer */}
        <div className="p-5 border-t border-border flex-shrink-0 bg-white safe-bottom">
          {needsSalt && (
            <div className="mb-3">
              <SideSaltChoice value={sideSalt} onChange={setSideSalt} />
            </div>
          )}
          {/* Every milkshake carries the allergy note — and the customer can flag
              this particular shake — right above the add button. */}
          {shakeItem && (
            <div className="mb-3 space-y-2">
              <AllergyNote compact />
              <ShakeAllergyCheckbox
                checked={allergy.flag}
                note={allergy.note}
                error={allergyError}
                onChange={(next) => { setAllergy(next); setAllergyError(''); }}
              />
            </div>
          )}
          <button
            type="button"
            onClick={handleConfirm}
            disabled={soldOut || (needsSalt && !sideSalt) || !!pendingRule}
            className={`w-full py-4 font-heading text-sm flex items-center justify-center gap-2 ${
              soldOut || (needsSalt && !sideSalt) || !!pendingRule ? 'bg-muted text-muted-foreground cursor-not-allowed' : 'btn-cherry chrome-hover'
            }`}
          >
            <Plus size={16} />
            {soldOut ? 'Sold Out' : pendingRule ? `Choose ${pendingRule.missing} more to continue` : needsSalt && !sideSalt ? 'Choose one to continue' : confirmLabel ? `${confirmLabel} · $${footerTotal.toFixed(2)}` : `Add to Order — $${footerTotal.toFixed(2)}`}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}