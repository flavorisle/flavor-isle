import React, { useState, useEffect } from 'react';
import { X, Plus, Minus, Trash2, ArrowRight, Pencil } from 'lucide-react';
import { useCart } from '@/context/CartContext';
import { useNavigate } from 'react-router-dom';
import CartItemModifiers from './CartItemModifiers';
import AdBannerStrip from './AdBannerStrip';
import CartDessertUpsell from './CartDessertUpsell';
import CartFallingLeaves from './CartFallingLeaves';
import CartPriceNotice from '@/components/CartPriceNotice';
import { missingRequiredChoice } from '@/lib/requiredDefaults';
import { optimizedImageUrl } from '@/lib/utils';
import { trackViewCart, foodItemToGa4 } from '@/lib/ga4Ecommerce';
import useLiveStatus from '@/hooks/useLiveStatus';
import ModifierModal from './ModifierModal';
import { withShakeFlavorLevel } from './ShakeFlavorControl';
import { saltNoteText } from '@/lib/sideSalt';
import { base44 } from '@/api/base44Client';

// Curbside is a pickup method — it maps to orderType 'pickup' with
// pickupMethod 'curbside' so cutoffs and fees behave exactly like pickup.
const ORDER_OPTIONS = [
  { key: 'pickup', label: 'Pickup', orderType: 'pickup', method: 'counter' },
  { key: 'curbside', label: 'Curbside', orderType: 'pickup', method: 'curbside' },
  { key: 'delivery', label: 'Delivery', orderType: 'delivery' },
  { key: 'dine_in', label: 'Dine-In', orderType: 'dine_in' },
];

export default function CartDrawer() {
  const {
    cartItems, isCartOpen, setIsCartOpen,
    updateQuantity, removeItem, replaceItem,
    orderType, setOrderType,
    pickupMethod, setPickupMethod,
    subtotal, deliveryFee, tax, total, totalItems,
    orderingEnabled, orderingClosedMessage,
    cutoffStatus,
    happyHourDiscount,
    menuSetting,
  } = useCart();
  const { deliveryEnabled } = useLiveStatus();
  const navigate = useNavigate();

  // Editing happens right here in the bag: the item's own customizer opens over
  // the drawer with that line's choices already in place, so nothing sends the
  // customer back to the product page to change a topping.
  const [editLine, setEditLine] = useState(null);
  const [editItem, setEditItem] = useState(null);
  const [loadingEditId, setLoadingEditId] = useState(null);

  const startEdit = async (line) => {
    const productId = line.productId || String(line.id || '').split('__')[0];
    // A combo or a box is edited as a whole on its own page, not line by line.
    if (line.comboParentId || line.comboGroup || !productId || productId.startsWith('combo-')) {
      const target = line.comboParentId || productId;
      if (target && !target.startsWith('combo-')) {
        setIsCartOpen(false);
        navigate(`/product/${target}`, { state: { editCartLineId: line.id } });
      }
      return;
    }
    setLoadingEditId(line.id);
    try {
      const record = await base44.entities.MenuItem.get(productId);
      if (record) {
        setEditLine(line);
        setEditItem(record);
      }
    } finally {
      setLoadingEditId(null);
    }
  };

  const handleEditConfirm = (selectedMods, extraCost, deluxeLabel, deluxeToppings, comboItems, allergyNote, coreLevel, saltNote) => {
    if (!editLine || !editItem) return;
    // The line's own name is kept (a shake's "+ Cherry" stays put); only its
    // Lite / Extra amount is re-applied from the picker.
    const baseName = String(editLine.name || editItem.name).replace(/^(Lite|Extra)\s+/i, '');
    replaceItem(editLine.id, {
      ...editLine,
      id: editItem.id,
      name: withShakeFlavorLevel(baseName, coreLevel),
      flavorLevel: coreLevel || undefined,
      price: editItem.price + extraCost,
      selectedModifiers: selectedMods,
      deluxeLabel: deluxeLabel || undefined,
      deluxeToppings: deluxeToppings || [],
      allergyNote: allergyNote || undefined,
      saltNote: saltNoteText(saltNote) || undefined,
    });
    setEditLine(null);
    setEditItem(null);
  };

  useEffect(() => {
    if (isCartOpen && cartItems.length > 0) {
      trackViewCart(cartItems.map(foodItemToGa4), cartItems.reduce((s, i) => s + i.price * i.quantity, 0));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isCartOpen]);

  if (!isCartOpen) return null;

  const handleCheckout = () => {
    // Go straight to checkout — the checkout page supports both signed-in
    // customers (prefilled details + rewards) and guests (manual entry).
    setIsCartOpen(false);
    navigate('/checkout');
  };

  return (
    <>
      {/* Overlay */}
      <div
        className="fixed inset-0 bg-black/40 z-[70] backdrop-blur-sm"
        onClick={() => setIsCartOpen(false)}
      />

      {/* Drawer */}
      <div className="fixed right-0 top-0 h-full w-full sm:w-96 bg-vanilla-malt z-[71] flex flex-col shadow-float-lg animate-slide-in-right">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-border bg-white">
          <div className="flex items-center gap-3">
            <img
              src={optimizedImageUrl('https://media.base44.com/images/public/6a3d84f2fe4ae4efe7f629bf/7c5e40c67_shoppingcart.png', 200, 200, 'fit')}
              alt="Your bag"
              width="200"
              height="200"
              className="w-10 h-10 object-contain"
            />
            <div>
              <h2 className="font-heading text-lg text-obsidian-roast">Your Order</h2>
              <p className="text-xs text-muted-foreground">{totalItems} item{totalItems !== 1 ? 's' : ''}</p>
            </div>
          </div>
          <button onClick={() => setIsCartOpen(false)} className="p-2 hover:bg-muted rounded-full transition-colors">
            <X size={20} />
          </button>
        </div>

        {/* Order Type Selector */}
        <div className="p-4 bg-white border-b border-border">
          <p className="text-xs font-semibold text-muted-foreground mb-2 uppercase tracking-widest">Order Type</p>
          <div className={`grid ${deliveryEnabled ? 'grid-cols-4' : 'grid-cols-3'} gap-2`}>
            {/* Issue #309: no Delivery pill at all while delivery is paused. */}
            {ORDER_OPTIONS.filter(opt => opt.orderType !== 'delivery' || deliveryEnabled).map(opt => {
              const disabled = cutoffStatus[opt.orderType] || (opt.method === 'curbside' && menuSetting?.curbside_enabled !== true);
              const active = orderType === opt.orderType && (!opt.method || pickupMethod === opt.method);
              return (
                <button
                  key={opt.key}
                  onClick={() => { setOrderType(opt.orderType); if (opt.method) setPickupMethod(opt.method); }}
                  disabled={disabled}
                  className={`py-2 text-xs font-heading rounded-xl transition-all ${
                    disabled
                      ? 'bg-gray-100 text-gray-300 cursor-not-allowed'
                      : active
                      ? 'bg-midnight-cherry text-white shadow-float'
                      : 'bg-muted text-muted-foreground hover:bg-gray-200'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Promo banners */}
        {cartItems.length > 0 && (
          <div className="px-4 pt-3">
            <AdBannerStrip placement="cart" compact />
          </div>
        )}

        {/* Items */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3 relative">
          <CartFallingLeaves />
          <CartPriceNotice className="mb-1" />
          {cartItems.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full gap-4 text-muted-foreground">
              <img
                src={optimizedImageUrl('https://media.base44.com/images/public/6a3d84f2fe4ae4efe7f629bf/7c5e40c67_shoppingcart.png', 400, 400, 'fit')}
                alt="Your bag"
                width="400"
                height="400"
                className="w-28 h-28 object-contain animate-float-up"
              />
              <p className="font-body">Your bag is empty</p>
              <button
                onClick={() => setIsCartOpen(false)}
                className="btn-cherry px-6 py-2.5 text-sm"
              >
                Browse Menu
              </button>
            </div>
          ) : (
            <>
            {cartItems.map(item => (
              <div key={item.id} className="card-diner p-3 flex gap-3">
                {(item.image_url_opt || item.image_url) && (
                  <img src={optimizedImageUrl(item.image_url_opt || item.image_url, 200, 200)} alt={item.name} width="200" height="200" loading="lazy" decoding="async" className="w-16 h-16 object-cover rounded-xl flex-shrink-0" />
                )}
                <div className="flex-1 min-w-0">
                  <p className="font-heading text-sm text-obsidian-roast truncate">{item.name}</p>
                  <CartItemModifiers modifiers={item.selectedModifiers} allergyNote={item.allergyNote} saltNote={item.saltNote} />
                  {missingRequiredChoice(item) && (
                    <button
                      type="button"
                      onClick={() => startEdit(item)}
                      className="mt-1 block text-left text-[12px] font-heading text-destructive underline"
                    >
                      Needs a choice: {missingRequiredChoice(item).group?.name}. Tap to pick.
                    </button>
                  )}
                  <p className="text-patina-mint font-semibold text-sm">${(item.price * item.quantity).toFixed(2)}</p>

                  <div className="flex items-center gap-2 mt-2">
                    <button
                      onClick={() => updateQuantity(item.id, item.quantity - 1)}
                      className="w-7 h-7 rounded-full bg-muted flex items-center justify-center hover:bg-midnight-cherry hover:text-white transition-colors"
                    >
                      <Minus size={12} />
                    </button>
                    <span className="font-heading text-sm w-4 text-center">{item.quantity}</span>
                    <button
                      onClick={() => updateQuantity(item.id, item.quantity + 1)}
                      className="w-7 h-7 rounded-full bg-muted flex items-center justify-center hover:bg-midnight-cherry hover:text-white transition-colors"
                    >
                      <Plus size={12} />
                    </button>
                    <button
                      onClick={() => startEdit(item)}
                      disabled={loadingEditId === item.id}
                      className="ml-auto inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-heading bg-patina-mint/10 text-patina-mint hover:bg-patina-mint/20 transition-colors disabled:opacity-60"
                      aria-label={`Edit ${item.name}`}
                      title={`Edit ${item.name}`}
                    >
                      <Pencil size={12} /> {loadingEditId === item.id ? 'Opening…' : 'Edit'}
                    </button>
                    <button
                      onClick={() => removeItem(item.id)}
                      className="p-1 text-muted-foreground hover:text-destructive transition-colors"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              </div>
            ))}
            <CartDessertUpsell />
            </>
          )}
        </div>

        {/* Footer totals + checkout */}
        {cartItems.length > 0 && (
          <div className="p-4 bg-white border-t border-border space-y-3 safe-bottom">
            <div className="space-y-1.5 text-sm">
              <div className="flex justify-between text-muted-foreground">
                <span>Subtotal</span>
                <span>${subtotal.toFixed(2)}</span>
              </div>
              {happyHourDiscount > 0 && (
                <div className="flex justify-between text-midnight-cherry font-semibold">
                  <span>Happy Hour — Unbeatable value (online)</span>
                  <span>−${happyHourDiscount.toFixed(2)}</span>
                </div>
              )}
              {deliveryFee > 0 && (
                <div className="flex justify-between text-muted-foreground">
                  <span>Delivery Fee</span>
                  <span>${deliveryFee.toFixed(2)}</span>
                </div>
              )}
              <div className="flex justify-between text-muted-foreground">
                <span>Tax (6%)</span>
                <span>${tax.toFixed(2)}</span>
              </div>
              <div className="flex justify-between font-heading text-obsidian-roast text-base pt-2 border-t border-border">
                <span>Total</span>
                <span>${total.toFixed(2)}</span>
              </div>
            </div>
            {orderingEnabled ? (
              <button
                onClick={handleCheckout}
                className="btn-cherry chrome-hover w-full py-4 text-sm font-heading flex items-center justify-center gap-2"
              >
                Checkout <ArrowRight size={16} />
              </button>
            ) : (
              <div className="rounded-2xl bg-muted text-center py-4 px-4 text-sm text-muted-foreground font-heading">
                {orderingClosedMessage}
              </div>
            )}
          </div>
        )}
      </div>

      {/* The line being edited opens here, over the bag, with its own choices
          already selected. */}
      {editItem && editLine && (
        <ModifierModal
          item={editItem}
          initialCartItem={editLine}
          confirmLabel="Update bag"
          onClose={() => { setEditLine(null); setEditItem(null); }}
          onConfirm={handleEditConfirm}
        />
      )}

    </>
  );
}