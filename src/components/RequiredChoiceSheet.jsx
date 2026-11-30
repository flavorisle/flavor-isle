import React from 'react';
import { createPortal } from 'react-dom';
import ModifierModal from './ModifierModal';
import { useCart } from '@/context/CartContext';
import { withShakeFlavorLevel } from './ShakeFlavorControl';
import { saltNoteText } from '@/lib/sideSalt';

// Issue #381 — the last stop before the bag.
//
// Any add that reaches the cart still owing a required choice lands here: the
// item's own modifier sheet, the same one /menu uses, opens over whatever page
// the customer is on. It cannot be dismissed into the bag without the pick,
// because the sheet itself refuses until every required group is satisfied.
// Nothing new is designed here; this only mounts the existing sheet.
export default function RequiredChoiceSheet() {
  const { needsChoice, confirmNeedsChoice, cancelNeedsChoice, addItem } = useCart();
  if (!needsChoice) return null;

  // The menu could not be read, so the line cannot be checked at all. It stays
  // out of the bag and the customer is told why, rather than being let through
  // to be refused at the pay button.
  if (needsChoice.unavailable) {
    return createPortal(
      <div className="fixed inset-0 z-[120] flex items-end sm:items-center justify-center bg-black/50 p-4" role="dialog" aria-modal="true">
        <div className="w-full max-w-sm bg-white p-5">
          <p className="font-heading text-sm mb-2">We couldn't check {needsChoice.item?.name || 'that item'} just now.</p>
          <p className="text-sm text-muted-foreground mb-4">
            Pull the menu down to refresh, then add it again. Nothing was added to your bag.
          </p>
          <button type="button" onClick={cancelNeedsChoice} className="w-full py-3 btn-cherry font-heading text-sm">
            Got it
          </button>
        </div>
      </div>,
      document.body,
    );
  }

  const item = needsChoice.item;

  const handleConfirm = (selectedMods, extraCost, deluxeLabel, deluxeToppings, comboItems, allergyNote, coreLevel, saltNote) => {
    confirmNeedsChoice({
      ...item,
      name: withShakeFlavorLevel(item.name, coreLevel),
      flavorLevel: coreLevel || undefined,
      price: (Number(item.price) || 0) + (Number(extraCost) || 0),
      selectedModifiers: selectedMods,
      deluxeLabel: deluxeLabel || undefined,
      deluxeToppings: deluxeToppings || [],
      allergyNote: allergyNote || undefined,
      saltNote: saltNoteText(saltNote) || undefined,
    });
    // A combo added from the sheet brings its companions with it.
    if (comboItems && comboItems.length > 0) comboItems.forEach((ci) => addItem(ci));
  };

  return (
    <ModifierModal
      item={item}
      confirmLabel="Add to Order"
      onClose={cancelNeedsChoice}
      onConfirm={handleConfirm}
    />
  );
}
