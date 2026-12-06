import React, { useState, useEffect, useMemo } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { base44 } from '@/api/base44Client';
import { getMenuItems } from '@/lib/menuCache';
import { ShoppingBag, Bike, Utensils, Search, Car, ArrowLeft, AlertCircle, Heart, Flame } from 'lucide-react';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import FindSmashieClueChip from '@/components/findSmashie/FindSmashieClueChip';
import Seo from '@/components/Seo';
import MenuStructuredData from '@/components/schema/MenuStructuredData';
import CartDrawer from '@/components/CartDrawer';
import ComboIsleAnnouncement from '@/components/ComboIsleAnnouncement';
import { optimizedImageUrl } from '@/lib/utils';
import TicketCard from '@/components/ui/TicketCard';
import PhotoTile from '@/components/ui/PhotoTile';
import PriceChip from '@/components/ui/PriceChip';
import ModifierModal from '@/components/ModifierModal';
import ShareItemButton from '@/components/ShareItemButton';
import { useAuth } from '@/lib/AuthContext';
import { isHappyHourItem, getHappyHourItemPrice } from '@/lib/happyHour';
import { withShakeFlavorLevel } from '@/components/ShakeFlavorControl';
import { productPath } from '@/lib/productSlug';
import { isDiscontinuedMenuItem, isExcludedFromMarketing } from '@/lib/menuMarketing';
import { isSaltQuestionItem, saltNoteText } from '@/lib/sideSalt';
import MenuShakeCard from '@/components/MenuShakeCard';
import ReviewCard from '@/components/reviews/ReviewCard';
import ShakeCustomizer from '@/components/ShakeCustomizer';
import CravingsBox from '@/components/CravingsBox';
import { useCart } from '@/context/CartContext';
import { getMenuSetting } from '@/lib/menuSettings';
import { itemCategoryKey, categoryLabel, categorySubtitle, sortCategories, sortItemsInCategory } from '@/lib/menuCategory';
import usePullToRefresh from '@/hooks/usePullToRefresh';
import PullRefreshIndicator from '@/components/PullRefreshIndicator';
import ConversionNudgeBar from '@/components/ConversionNudgeBar';
import SocialProofStrip from '@/components/SocialProofStrip';
import AdBannerStrip from '@/components/AdBannerStrip';
import HappyHourBanner from '@/components/HappyHourBanner';
import MilkshakePromoBanner from '@/components/MilkshakePromoBanner';
import MenuCategoryChips from '@/components/MenuCategoryChips';
import LiveMenuNote from '@/components/menu/LiveMenuNote';
import SignUpNudge from '@/components/SignUpNudge';
import OrderAgainSection from '@/components/orderAgain/OrderAgainSection';
import MadeFreshBanner from '@/components/MadeFreshBanner';
import RestaurantGuruBadge from '@/components/RestaurantGuruBadge';
import FindSmashiePromo from '@/components/findSmashie/FindSmashiePromo';
import FamilyBundleCard from '@/components/family/FamilyBundleCard';
import WeekendPartyPackCard from '@/components/packs/WeekendPartyPackCard';
import { ORDER_TYPE_IMAGES } from '@/lib/orderTypeImages';
import useLiveStatus from '@/hooks/useLiveStatus';
import { trackViewItemList, trackSelectItem, foodItemToGa4 } from '@/lib/ga4Ecommerce';

// Pickup / delivery estimates quote the live busyness stage's own timeframe,
// the same string the status bar shows, so no two surfaces can disagree.
const ORDER_TYPE_CONFIG = (wait, deliveryEnabled) => ({
  pickup: { icon: ShoppingBag, label: 'Pickup', time: wait },
  curbside: { icon: Car, label: 'Curbside', time: wait },
  delivery: { icon: Bike, label: 'Delivery', time: deliveryEnabled ? wait : 'Paused' },
  dine_in: { icon: Utensils, label: 'Dine-In', time: 'Seat yourself' }
});

// ── One menu item as a kitchen-ticket row (issue #339) ──
// A small square photo beside the name, the price on a chip, then the
// description and the row's actions. The page owns this presentation; the
// ordering behaviour is the one the menu has always had — add, customize,
// favorite, share, sold-out and Happy Hour pricing all still come from the
// same cart and the same ModifierModal.
const ROW_TONES = {
  yellow: 'bg-smashie-yellow text-[#003366]',
  cherry: 'bg-midnight-cherry text-white',
  navy: 'bg-obsidian-roast text-white',
};

function MenuRow({ item, autoOpen }) {
  const { addItem, orderingEnabled, orderingClosedMessage, menuSetting } = useCart();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [added, setAdded] = useState(false);
  const [showModal, setShowModal] = useState(!!autoOpen);
  const [isFavorite, setIsFavorite] = useState(false);
  const [savingFavorite, setSavingFavorite] = useState(false);

  const hasModifiers = (item.modifiers || []).length > 0;
  const soldOut = item.is_available === false;
  const imageUrl = item.image_url_opt || item.image_url;
  const showPhoto = imageUrl && !isDiscontinuedMenuItem(item);
  const showMarketingBadge = !isExcludedFromMarketing(item);
  const isHappyHour = isHappyHourItem(item, menuSetting);
  const happyHourPrice = isHappyHour ? getHappyHourItemPrice(item, menuSetting) : null;

  // Share-link focus: /menu?item=<id> opens this row's customization view.
  useEffect(() => { setShowModal(!!autoOpen); }, [autoOpen]);

  useEffect(() => {
    if (!user?.id) return;
    base44.entities.Favorite.filter({ user_id: user.id, menu_item_id: item.id })
      .then((favs) => setIsFavorite((favs || []).length > 0))
      .catch(() => {});
  }, [item.id, user?.id]);

  const toggleFavorite = async (e) => {
    e?.stopPropagation();
    if (!user?.id) return;
    const wasFavorite = isFavorite;
    setIsFavorite(!wasFavorite);
    setSavingFavorite(true);
    try {
      if (wasFavorite) {
        const favs = await base44.entities.Favorite.filter({ user_id: user.id, menu_item_id: item.id });
        if (favs?.length > 0) await base44.entities.Favorite.delete(favs[0].id);
      } else {
        await base44.entities.Favorite.create({
          user_id: user.id,
          menu_item_id: item.id,
          menu_item_name: item.name,
          menu_item_price: item.price,
          menu_item_image: imageUrl,
          menu_item_category: item.category,
        });
      }
    } catch (err) {
      console.error('Error toggling favorite:', err);
      setIsFavorite(wasFavorite);
    } finally {
      setSavingFavorite(false);
    }
  };

  // The photo opens the item's own page — the same destination and the same
  // select-item event the menu has always used.
  const handleOpen = (e) => {
    e?.stopPropagation();
    trackSelectItem(foodItemToGa4(item));
    navigate(productPath(item));
  };

  const handleAdd = (e) => {
    e?.stopPropagation();
    if (!orderingEnabled) return;
    if (hasModifiers || isSaltQuestionItem(item)) {
      trackSelectItem(foodItemToGa4(item));
      setShowModal(true);
    } else {
      addItem(item);
      setAdded(true);
      setTimeout(() => setAdded(false), 1200);
    }
  };

  const handleConfirm = (selectedMods, extraCost, deluxeLabel, deluxeToppings, comboItems, allergyNote, coreLevel, saltNote) => {
    addItem({
      ...item,
      name: withShakeFlavorLevel(item.name, coreLevel),
      flavorLevel: coreLevel || undefined,
      price: item.price + extraCost,
      selectedModifiers: selectedMods,
      deluxeLabel: deluxeLabel || undefined,
      deluxeToppings: deluxeToppings || [],
      allergyNote: allergyNote || undefined,
      saltNote: saltNoteText(saltNote) || undefined,
    });
    if (comboItems && comboItems.length > 0) comboItems.forEach((ci) => addItem(ci));
    setShowModal(false);
    setAdded(true);
    setTimeout(() => setAdded(false), 1200);
  };

  const badges = [];
  if (showMarketingBadge && item.is_fan_favorite && !soldOut) badges.push({ label: 'Fan Favorite', tone: 'yellow' });
  if (showMarketingBadge && !item.is_fan_favorite && item.is_featured && !soldOut) badges.push({ label: 'Special', tone: 'cherry' });
  if (soldOut) badges.push({ label: 'Sold Out', tone: 'navy' });
  if (isHappyHour && !soldOut) badges.push({ label: 'Happy Hour · Online', tone: 'cherry' });

  const shownPrice = isHappyHour && happyHourPrice !== null ? happyHourPrice : item.price;
  const wasPrice = isHappyHour && happyHourPrice !== null ? item.price : null;

  return (
    <>
      {showModal && (
        <ModifierModal item={item} autoCombo={false} onClose={() => setShowModal(false)} onConfirm={handleConfirm} />
      )}
      <TicketCard
        title={item.name}
        price={
          <span className="flex items-center gap-1.5">
            {wasPrice != null && (
              <span className="text-xs tabular-nums text-muted-foreground line-through">${Number(wasPrice).toFixed(2)}</span>
            )}
            <PriceChip amount={shownPrice} />
          </span>
        }
        leading={
          <button
            type="button"
            onClick={handleOpen}
            aria-label={`View ${item.name}`}
            className="block tap-44 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-midnight-cherry focus-visible:ring-offset-2"
          >
            <PhotoTile
              imageUrl={showPhoto ? imageUrl : null}
              alt={item.name}
              size="sm"
              className={soldOut ? 'grayscale opacity-60' : ''}
            />
          </button>
        }
        meta={badges.length > 0 ? badges.map((b) => (
          <span key={b.label} className={`rounded-full px-2.5 py-0.5 font-heading text-[10px] uppercase tracking-wider ${ROW_TONES[b.tone] || ROW_TONES.cherry}`}>
            {b.label}
          </span>
        )) : null}
      >
        {item.is_trending && (
          <div className="mb-1.5 inline-flex items-center gap-1 rounded-full bg-midnight-cherry px-2.5 py-0.5 font-heading text-[10px] uppercase tracking-wider text-white">
            <Flame size={10} className="text-smashie-yellow" /> {item.trending_label || 'Trending'}
          </div>
        )}

        {item.description && (
          <p className="text-sm leading-relaxed line-clamp-2 text-muted-foreground">{item.description}</p>
        )}

        {item.tags && item.tags.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-1">
            {item.tags.slice(0, 3).map((tag) => (
              <span key={tag} className="rounded-full bg-patina-mint/10 px-2 py-0.5 text-xs font-semibold text-patina-mint">{tag}</span>
            ))}
          </div>
        )}

        {item.calories && <p className="mt-1 text-xs text-muted-foreground">{item.calories} cal</p>}

        {hasModifiers && (
          <p className="mt-1 text-xs text-muted-foreground">
            {item.modifiers.length} customization{item.modifiers.length !== 1 ? 's' : ''} available
          </p>
        )}

        <div className="mt-3 flex items-center gap-2">
          {user && (
            <button
              type="button"
              onClick={toggleFavorite}
              disabled={savingFavorite}
              aria-label="Save to favorites"
              className="flex h-11 w-11 items-center justify-center rounded-full bg-muted transition-colors hover:bg-white disabled:opacity-60"
            >
              <Heart size={18} className={isFavorite ? 'fill-midnight-cherry text-midnight-cherry' : 'text-gray-400'} />
            </button>
          )}
          <ShareItemButton itemId={item.id} variant="icon" ariaLabel={`Share ${item.name}`} />
          <button
            type="button"
            onClick={handleAdd}
            disabled={soldOut || !orderingEnabled}
            title={!orderingEnabled ? orderingClosedMessage : ''}
            className={`ml-auto inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 font-heading text-sm transition-colors tap-44 ${
              soldOut || !orderingEnabled
                ? 'bg-muted text-muted-foreground cursor-not-allowed'
                : added
                  ? 'bg-patina-mint text-white'
                  : 'bg-midnight-cherry text-white hover:bg-red-800'
            }`}
          >
            {soldOut ? 'Sold Out' : !orderingEnabled ? 'Ordering Closed' : added ? 'Added to Bag!' : hasModifiers ? 'Customize & Add' : 'Add to Order'}
          </button>
        </div>
      </TicketCard>
    </>
  );
}

// Real Google reviews under the Kentucky burger copy. Approved by Wesley Nov 14, 2026 (issue #295). Additions only.
const menuReviews = [
  { label: 'A chef passing thru', quote: 'I’m a chef myself, absolutely TOP 3 burgers I’ve ever had in my life including ones I make myself. Mushroom swiss burger was to die for.' },
  { label: 'Tony Houchens', quote: 'Best cheeseburgers and milkshakes in Kentucky!!!! ❤️' },
  { label: 'Virginia Brown', quote: 'Best fries and cheeseburgers in Kentucky' },
  { label: 'Chad Cuba', quote: 'Best cheeseburger on the planet hands down. What an awesome little place. Friendly staff, neat little spot with the best cheeseburger I\'ve ever had in my life!!' },
];

export default function Menu() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [hiddenCats, setHiddenCats] = useState([]);
  const [categoryOrder, setCategoryOrder] = useState([]);
  const [renames, setRenames] = useState({});
  const [subtitles, setSubtitles] = useState({});
  const [itemOrder, setItemOrder] = useState({});
  const [activeShake, setActiveShake] = useState(null);
  const { orderType, setOrderType, pickupMethod, setPickupMethod, setIsCartOpen, totalItems, orderingEnabled, orderingClosedMessage, menuSetting } = useCart();
  const { level, wait, deliveryEnabled } = useLiveStatus();
  const ORDER_TYPES = ORDER_TYPE_CONFIG(wait || '~14 min', deliveryEnabled);
  const location = useLocation();
  const navigate = useNavigate();

  // Share-link focus: /menu?item=<id> opens that item's customization view.
  // Keyed by the stable item id so the link survives name/category changes.
  const focusItemId = useMemo(() => {
    const params = new URLSearchParams(location.search);
    return params.get('item') || null;
  }, [location.search]);

  const focusedItem = focusItemId ? items.find((i) => i.id === focusItemId) : null;
  const focusMissing = !!focusItemId && !loading && !focusedItem;

  useEffect(() => {
    if (focusedItem && itemCategoryKey(focusedItem) === 'Whirl & Twirl') setActiveShake(focusedItem);
  }, [focusedItem?.id]);

  // Scroll the focused card into view once the items have loaded.
  useEffect(() => {
    if (!focusItemId || loading || items.length === 0) return;
    const t = setTimeout(() => {
      const el = document.getElementById(`menu-item-${focusItemId}`);
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'center' });
    }, 100);
    return () => clearTimeout(t);
  }, [focusItemId, loading, items.length]);

  // Coming from /menu-categories: jump straight to the category that was tapped.
  const categoryJump = location.state?.category || null;
  useEffect(() => {
    if (!categoryJump || loading || items.length === 0) return;
    const id = `menu-cat-${categoryJump.replace(/[^a-zA-Z0-9]/g, '')}`;
    const t = setTimeout(() => {
      const el = document.getElementById(id);
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 150);
    return () => clearTimeout(t);
  }, [categoryJump, loading, items.length]);

  // Order-type tiles — curbside is a pickup variant (orderType 'pickup' +
  // pickupMethod 'curbside'), so its active/onClick differ from counter pickup.
  const orderTiles = [
    { key: 'pickup', label: ORDER_TYPES.pickup.label, time: ORDER_TYPES.pickup.time, img: ORDER_TYPE_IMAGES.pickup, onSelect: () => { setOrderType('pickup'); setPickupMethod('counter'); }, isActive: orderType === 'pickup' && pickupMethod !== 'curbside' },
    { key: 'curbside', label: ORDER_TYPES.curbside.label, time: ORDER_TYPES.curbside.time, img: ORDER_TYPE_IMAGES.curbside, onSelect: () => { setOrderType('pickup'); setPickupMethod('curbside'); }, isActive: orderType === 'pickup' && pickupMethod === 'curbside' },
    // Issue #309: no Delivery tile at all while delivery is paused.
    ...(deliveryEnabled ? [{ key: 'delivery', label: ORDER_TYPES.delivery.label, time: ORDER_TYPES.delivery.time, img: ORDER_TYPE_IMAGES.delivery, onSelect: () => setOrderType('delivery'), isActive: orderType === 'delivery' }] : []),
    { key: 'dine_in', label: ORDER_TYPES.dine_in.label, time: ORDER_TYPES.dine_in.time, img: ORDER_TYPE_IMAGES.dine_in, onSelect: () => setOrderType('dine_in'), isActive: orderType === 'dine_in' },
  ];

  const reload = async () => {
    try {
      const s = await getMenuSetting();
      setHiddenCats(s.hidden_categories || []);
      setCategoryOrder(s.category_sort_order || []);
      setRenames(s.category_renames || []);
      setSubtitles(s.category_subtitles || {});
      setItemOrder(s.category_item_order || {});
    } catch (e) {}
    try {
      const data = await getMenuItems();
      // A sold-out item is left off the menu entirely, not shown with a badge:
      // it cannot be ordered, and a "Sold Out" row is what makes search engines
      // and AI assistants report the store as out of stock.
      const visible = (data || []).filter((i) => !i.is_hidden && i.is_available !== false);
      setItems(visible);
      trackViewItemList(visible.map(foodItemToGa4), { item_list_id: 'menu', item_list_name: 'Menu' });
    } catch (e) {}
    setLoading(false);
  };

  useEffect(() => { reload(); }, []);
  const { pull, refreshing } = usePullToRefresh(reload);

  // Keep the Shake Isle page intact while showing its orderable shakes and malt on the menu.
  const SHAKE_KEY = 'Whirl & Twirl';

  // The premium Blend & Bliss shakes belong inside the Shake Isle section as
  // their own carousel instead of a separate menu row, so the section holds the
  // hand-spun flavors first and the Bliss shakes directly beneath them.
  const BLISS_KEY_RE = /blend\s*&\s*bliss/i;

  // Items matching the search, excluding hidden categories.
  const visibleItems = items.filter((item) => {
    const key = itemCategoryKey(item);
    if (hiddenCats.includes(key)) return false;
    const matchSearch = !search ||
    item.name.toLowerCase().includes(search.toLowerCase()) ||
    (item.description || '').toLowerCase().includes(search.toLowerCase());
    return matchSearch;
  });

  // Group items by effective category; one row per category (items scroll left→right).
  const rows = (() => {
    if (search) {
      return [{ key: 'Results', items: visibleItems, isShakeBanner: false }];
    }
    const map = {};
    for (const item of visibleItems) {
      const key = itemCategoryKey(item);
      if (!map[key]) map[key] = [];
      map[key].push(item);
    }
    const keys = Object.keys(map);
    return sortCategories(keys, categoryOrder).map((key) => ({
      key,
      items: sortItemsInCategory(map[key], itemOrder[key] || []),
      isShakeBanner: key === SHAKE_KEY,
    }));
  })();

  // Restaurant Guru 2026 "Best burgers" badge goes on the first burger row only
  // (Old-Fashioned Burgers, which leads the admin sort order). Matched on the
  // category key, not the label, so an admin rename does not move it.
  const burgerRowKey = (search ? null : (rows.find((r) => /burger/i.test(r.key)) || {}).key) || null;

  // Blend & Bliss renders nested inside the Shake Isle section when that row exists.
  const blissRow = (search ? null : rows.find((r) => BLISS_KEY_RE.test(r.key))) || null;

  return (
    <div className="min-h-screen" style={{ backgroundColor: 'var(--vanilla-malt)' }}>
      <Seo
        path="/menu"
        title="Flavor Isle Menu — Burgers, Shakes & Sides | Smiths Grove, KY"
        description="See the full Flavor Isle menu: hand-patted burgers, real-fruit milkshakes, curly fries and daily specials. Order online for pickup off I-65 Exit 38."
        ogTitle="Flavor Isle Menu — Burgers, Shakes & Sides | Smiths Grove, KY"
        ogDescription="See the full Flavor Isle menu: hand-patted burgers, real-fruit milkshakes, curly fries and daily specials. Order online for pickup off I-65 Exit 38."
        ogImage="https://base44.app/api/apps/6a95fe085a23d5fd44d8cc53/files/mp/public/6a95fe085a23d5fd44d8cc53/8bd9c4f84_card-menu.png"
        ogImageAlt="Flavor Isle menu preview card with hand-patted burger and milkshake"
      />
      <MenuStructuredData rows={rows} renames={renames} />
      <Navbar />
      <CartDrawer />
      <PullRefreshIndicator pull={pull} refreshing={refreshing} />
      <ConversionNudgeBar />
      <div className="bg-obsidian-roast py-14 px-4 sm:px-6">
        <div className="max-w-7xl mx-auto">
          <p className="text-sm font-heading uppercase tracking-widest mb-2 text-[hsl(var(--primary))]">ORDER ONLINE</p>
          <h1 className="font-heading text-5xl text-white mb-6">The Flavor Isle Menu</h1>
          <div className="mb-6">
            <SocialProofStrip tone="light" />
          </div>

          {/* Order type switcher */}
          <div className="flex flex-col lg:flex-row gap-6 items-center lg:items-stretch">
          <div className={`grid ${deliveryEnabled ? 'grid-cols-4' : 'grid-cols-3'} gap-2 sm:gap-3 max-w-xl w-full`}>
            {orderTiles.map(t => (
              <button
                key={t.key}
                onClick={t.onSelect}
                className={`group relative overflow-hidden rounded-2xl aspect-square transition-all ${
                  t.isActive ? 'ring-4 ring-smashie-yellow shadow-float' : 'ring-2 ring-white/40 hover:ring-white/70'
                }`}
              >
                <img
                  src={optimizedImageUrl(t.img, 400, 400)}
                  alt={t.label}
                  width="400"
                  height="400"
                  loading="lazy"
                  decoding="async"
                  className={`w-full h-full object-cover transition-transform group-hover:scale-105 ${t.isActive ? '' : 'opacity-90 group-hover:opacity-100'}`}
                />
                {/* Item-card style: gradient overlay so the label/time overlap
                    the artwork instead of sitting on a solid plate. */}
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent" />
                <div className="absolute inset-x-0 bottom-0 px-1.5 py-2 text-center">
                  <span className={`block font-heading text-base leading-none ${t.isActive ? 'text-smashie-yellow' : 'text-white'}`}>
                    {t.label}
                  </span>
                  <span className="text-xs font-body font-semibold text-white">{t.time}</span>
                </div>
              </button>
            ))}
          </div>
          </div>
        </div>
      </div>

      {/* Sits under the hero and above every category — says what the menu is and where it is. */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-10">
        <h2 className="font-heading text-2xl sm:text-3xl text-obsidian-roast mb-3">Best Burgers in Kentucky</h2>
        <p className="text-muted-foreground max-w-3xl leading-relaxed">
          Hand-patted since 1964 and called the best burgers in Kentucky by people who took the exit to find out. If you are hunting the best burger near I-65 in Kentucky, Exit 38 puts you in our parking lot two minutes after you leave the interstate.
        </p>
        {/* Real Google reviews under the Kentucky burger copy. Approved by Wesley Nov 14, 2026 (issue #295). Additions only. */}
        <div className="relative mt-6 -mx-4 sm:mx-0 overflow-hidden review-ticker-fade motion-reduce:overflow-x-auto" aria-label="Google reviews">
          <div className="flex w-max gap-4 animate-ticker-x hover:[animation-play-state:paused] focus-within:[animation-play-state:paused] motion-reduce:animate-none motion-reduce:overflow-x-auto">
            {menuReviews.map((review) => (
              <ReviewCard key={review.label} className="w-[280px] sm:w-[340px] shrink-0" name={review.label} text={review.quote} source="Google" />
            ))}
            <div className="flex gap-4 pr-4" aria-hidden="true">
              {menuReviews.map((review) => (
                <ReviewCard key={`dup-${review.label}`} className="w-[280px] sm:w-[340px] shrink-0" name={review.label} text={review.quote} source="Google" />
              ))}
            </div>
          </div>
        </div>
      </section>

      {!orderingEnabled &&
      <div className="bg-midnight-cherry text-white text-center text-sm font-heading py-3 px-4 tracking-wide animate-float-up">
          {orderingClosedMessage}
        </div>
      }

      <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-6">
        <HappyHourBanner />
      </div>
      <AdBannerStrip placement="menu" />

      {!search && !loading && rows.some((r) => r.isShakeBanner || r.items.length > 0) && (
        <MenuCategoryChips rows={rows} renames={renames} subtitles={subtitles} />
      )}

      {/* Returning customers: what they ordered last time, one card per item */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <OrderAgainSection items={items} />
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-6">
        <SignUpNudge variant="compact" />
      </div>

      {/* Search */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6">
        <div className="relative max-w-md">
          <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <input
            type="text"
            placeholder="Search the menu…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-11 pr-4 py-3 bg-white border border-border rounded-2xl text-sm focus:outline-none focus:ring-2 focus:ring-midnight-cherry/30 focus:border-midnight-cherry" />
          
        </div>
      </div>

      {/* Find Smashie — Oct 15 to Nov 1 hide & seek promo */}
      <FindSmashiePromo />

      {/* Share-link unavailable state — the item id is hidden, deleted, or invalid */}
      {focusMissing && (
        <div className="max-w-3xl mx-auto px-4 sm:px-6 mt-4">
          <div className="card-diner p-6 text-center">
            <div className="w-12 h-12 bg-midnight-cherry/10 rounded-full flex items-center justify-center mx-auto mb-3">
              <AlertCircle size={22} className="text-midnight-cherry" />
            </div>
            <h3 className="font-heading text-xl text-obsidian-roast mb-1">This item isn't available</h3>
            <p className="text-sm text-muted-foreground mb-4">
              The link you opened may be for an item that's sold out, no longer on the menu, or hidden. Browse the full menu below.
            </p>
            <button
              onClick={() => navigate('/menu')}
              className="btn-cherry chrome-hover px-6 py-2.5 text-sm font-heading inline-flex items-center gap-2"
            >
              <ArrowLeft size={15} /> Back to full menu
            </button>
          </div>
        </div>
      )}

      {/* How the menu tracks real stock — visible text, not just an FAQ entry */}
      <LiveMenuNote />

      {/* Menu content — one horizontal row per category */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 pb-24">
        {!search && !loading && items.length > 0 && (
          <>
            {/* Family bundle banner — pinned above every category section. It is
                a standalone card: no category is moved, renamed, reordered or
                hidden, and no MenuSetting field is touched. Renders nothing
                while FAMILY_BUNDLE_ENABLED is false. */}
            <FamilyBundleCard items={items} />
            {/* Weekend Party Pack — its own card above every category, next to
                the family bundle. No category is moved, renamed, hidden or
                reordered, and no MenuSetting field is touched. Renders nothing
                while WEEKEND_PARTY_PACK_ENABLED is false. */}
            <WeekendPartyPackCard items={items} />
            <CravingsBox items={items} />
          </>
        )}
        {loading ?
        <div className="text-center py-20 text-muted-foreground">
            <div className="w-10 h-10 border-4 border-gray-200 rounded-full animate-spin mx-auto mb-4" style={{ borderTopColor: 'var(--midnight-cherry)' }} />
            <p className="font-heading">Loading menu…</p>
          </div> :
        !rows.some((r) => r.isShakeBanner || r.items.length > 0) ?
        <div className="text-center py-20 text-muted-foreground">
            <p className="text-4xl mb-4">🍽️</p>
            <p className="font-heading text-lg">No items found</p>
            <p className="text-sm">Try a different search term</p>
          </div> :

        <div className="space-y-12">
            {rows.map(({ key, items: rowItems, isShakeBanner }) =>
          BLISS_KEY_RE.test(key) && rows.some((r) => r.isShakeBanner) ? null :
          isShakeBanner ? (
            <div key={key} id={`menu-cat-${key.replace(/[^a-zA-Z0-9]/g, '')}`} className="cv-section">
              <div className="flex items-center gap-4 mb-5">
                <div>
                  <h2 className="font-heading text-2xl text-obsidian-roast whitespace-nowrap">Whirl &amp; Twirl</h2>
                  {categorySubtitle(SHAKE_KEY, renames, subtitles) && (
                    <p className="font-body text-[14px] sm:text-[15px] mt-1" style={{ color: '#6B7280' }}>
                      {categorySubtitle(SHAKE_KEY, renames, subtitles)}
                    </p>
                  )}
                </div>
                <div className="flex-1 h-px bg-border" />
              </div>
              <MilkshakePromoBanner variant="strip" />
              <div className="flex gap-6 overflow-x-auto scrollbar-hide pt-5 pb-2 snap-x">
                {rowItems.map((item) => (
                  <div key={item.id} id={`menu-item-${item.id}`} className="snap-start flex-shrink-0">
                    <MenuShakeCard item={item} onSelect={setActiveShake} orderingEnabled={orderingEnabled} overrides={menuSetting?.modifier_overrides} />
                  </div>
                ))}
              </div>
              {blissRow && blissRow.items.length > 0 && (
                <div id="menu-cat-BlendBliss" className="mt-10">
                  <div className="flex items-center gap-4 mb-5">
                    <div>
                      <h3 className="font-heading text-xl text-obsidian-roast whitespace-nowrap">{categoryLabel(blissRow.key, renames)}</h3>
                      {categorySubtitle(blissRow.key, renames, subtitles) && (
                        <p className="font-body text-[14px] sm:text-[15px] mt-1" style={{ color: '#6B7280' }}>
                          {categorySubtitle(blissRow.key, renames, subtitles)}
                        </p>
                      )}
                    </div>
                    <div className="flex-1 h-px bg-border" />
                    <span className="text-sm text-muted-foreground">{blissRow.items.length} item{blissRow.items.length !== 1 ? 's' : ''}</span>
                  </div>
                  <div className="flex gap-6 overflow-x-auto scrollbar-hide pb-2 snap-x">
                    {blissRow.items.map((item) => (
                      <div key={item.id} id={`menu-item-${item.id}`} className="snap-start flex-shrink-0 w-80 sm:w-96">
                        <MenuRow item={item} autoOpen={item.id === focusItemId} />
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : (
          <div key={key} id={`menu-cat-${key.replace(/[^a-zA-Z0-9]/g, '')}`} className="cv-section">
                <div className="flex items-center gap-4 mb-5">
                  <div>
                    <h2 className="font-heading text-2xl text-obsidian-roast whitespace-nowrap">
                      {search ? 'Search Results' : categoryLabel(key, renames)}
                    </h2>
                    {!search && categorySubtitle(key, renames, subtitles) && (
                      <p className="font-body text-[14px] sm:text-[15px] mt-1" style={{ color: '#6B7280' }}>
                        {categorySubtitle(key, renames, subtitles)}
                      </p>
                    )}
                  </div>
                  <div className="flex-1 h-px bg-border" />
                  <span className="text-sm text-muted-foreground">{rowItems.length} item{rowItems.length !== 1 ? 's' : ''}</span>
                </div>
                {key === burgerRowKey && (
                  <div className="flex justify-center mb-5">
                    <RestaurantGuruBadge />
                  </div>
                )}
                {!search && /crunch\s*&\s*munch/i.test(key) && (
                  <p className="text-sm text-muted-foreground -mt-3 mb-4">
                    Our sides aren’t salted — add salt packets at checkout if you’d like them.
                  </p>
                )}
                <div className="space-y-3">
                  {rowItems.map((item) =>
              <div key={item.id} id={`menu-item-${item.id}`}>
                      {itemCategoryKey(item) === SHAKE_KEY
                        ? <MenuShakeCard item={item} onSelect={setActiveShake} orderingEnabled={orderingEnabled} overrides={menuSetting?.modifier_overrides} />
                        : <MenuRow item={item} autoOpen={item.id === focusItemId} />}
                    </div>
              )}
                </div>
              </div>
          )
          )}
          </div>
        }
      </div>

      <MadeFreshBanner />

      {/* Floating cart bubble */}
      {totalItems > 0 &&
      <button
        onClick={() => setIsCartOpen(true)}
        style={{ bottom: 'calc(5rem + env(safe-area-inset-bottom))' }}
        className="fixed right-6 md:!bottom-6 bg-midnight-cherry text-white px-6 py-4 rounded-2xl shadow-float-lg flex items-center gap-3 z-[60] animate-float-up hover:bg-red-800 transition-colors">
        
          <div className="relative">
            <ShoppingBag size={22} />
            <span className="absolute -top-2 -right-2 bg-patina-mint text-white text-xs w-5 h-5 rounded-full flex items-center justify-center font-heading">
              {totalItems}
            </span>
          </div>
          <span className="font-heading text-sm">View Order</span>
        </button>
      }

      <FindSmashieClueChip />
      <ComboIsleAnnouncement />
      <Footer />
      <ShakeCustomizer open={!!activeShake} onClose={() => setActiveShake(null)} shakeItem={activeShake} />
    </div>);

}