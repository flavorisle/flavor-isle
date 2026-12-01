import React, { useState, useEffect } from 'react';
import { ArrowRight, ShoppingBag, Plus } from 'lucide-react';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import Seo from '@/components/Seo';
import CartDrawer from '@/components/CartDrawer';
import FindSmashieFreeShakeBanner from '@/components/findSmashie/FindSmashieFreeShakeBanner';
import ShakeCustomizer from '@/components/ShakeCustomizer';
import PremiumShakesSection from '@/components/PremiumShakesSection';
import MaltShakesSection from '@/components/MaltShakesSection';
import ShakeIsleStory from '@/components/ShakeIsleStory';
import ShakeDeliveryFaq from '@/components/shakes/ShakeDeliveryFaq';
import AllergyNote from '@/components/AllergyNote';
import FlavorAmountLegend from '@/components/FlavorAmountLegend';
import FindSmashiePromo from '@/components/findSmashie/FindSmashiePromo';
import { Link, useSearchParams } from 'react-router-dom';
import { useCart } from '@/context/CartContext';
import { applyModifierOverrides } from '@/lib/modifierOverrides';
import { base44 } from '@/api/base44Client';
import { getShakeItems, getMenuItems } from '@/lib/menuCache';
import { BLISS_CATEGORY, SKIP_ITEM_NAMES } from '@/lib/buildCards';
import { flavorNameFromItem, flavorEmojiByName } from '@/lib/shakeConfig';
import { optimizedImageUrl } from '@/lib/utils';

// The Milkshakes page lists every individual milkshake item from Square's
// "Whirl & Twirl" category as its own card. Tapping a card opens the
// ShakeCustomizer where the customer picks size, base, and extra flavors.
export default function Milkshakes() {
  const { setIsCartOpen, menuSetting } = useCart();
  const [searchParams] = useSearchParams();
  const blissId = searchParams.get('bliss');
  const [shakes, setShakes] = useState([]);
  const [blissCount, setBlissCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [activeShake, setActiveShake] = useState(null);

  useEffect(() => {
    // The Bliss count comes from Square's "Blend & Bliss" category, so the Shake
    // Isle total follows the menu instead of a hardcoded number.
    Promise.all([
      getShakeItems(),
      getMenuItems(),
    ])
      .then(([items, all]) => {
        // Sort alphabetically by name for a consistent display order.
        // Removed (is_hidden) items are already excluded by the filter query.
        // Sold-out items stay visible so the Shake Isle reflects what's out
        // of stock today — they render as disabled "Sold Out" cards below.
        const sorted = (items || [])
          .sort((a, b) => (a.name || '').localeCompare(b.name || ''));
        setShakes(sorted);

        // Promote-only count: hidden items and the generic placeholder are out,
        // sold-out flavors still count because they're still on the board.
        const skip = new Set(SKIP_ITEM_NAMES.map((n) => String(n).trim().toLowerCase()));
        setBlissCount(
          (all || []).filter(
            (i) =>
              i.square_category === BLISS_CATEGORY &&
              i.is_hidden !== true &&
              !skip.has(String(i.name || '').trim().toLowerCase()),
          ).length,
        );
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  // "From" price = item base + cheapest size option (if any).
  const getFromPrice = (item) => {
    // Admin modifier controls apply here too (hidden or sold-out sizes, site
    // price overrides), so the "from" price reflects the sizes customers can
    // actually pick.
    const sizeGroup = applyModifierOverrides(item.modifiers, menuSetting?.modifier_overrides)
      .find((g) => (g.name || '').toLowerCase().includes('size'));
    const sizeOpts = (sizeGroup?.modifiers || []).filter((m) => !m.sold_out);
    const minSizePrice = sizeOpts.length ? Math.min(...sizeOpts.map((o) => o.price || 0)) : 0;
    return ((item.price || 0) + minSizePrice).toFixed(2);
  };

  // Cheapest shake on the board — quoted in the delivery FAQ as a real price.
  const fromPrice = shakes.length
    ? Math.min(...shakes.map((s) => Number(getFromPrice(s))))
    : null;

  const openCustomizer = (shake) => setActiveShake(shake);
  const closeCustomizer = () => setActiveShake(null);

  // Malt shakes live in their own section with an explainer, separate from
  // the core flavor grid.
  const maltShakes = shakes.filter((s) => /malt/i.test(s.name || ''));
  const regularShakes = shakes.filter((s) => !/malt/i.test(s.name || ''));

  // Total shake count includes the Bliss shakes (shown in their own section) and
  // the malt, so the hero reflects every shake we offer.
  const totalFlavors = regularShakes.length + maltShakes.length + blissCount;
  const heroBreakdown = [
    regularShakes.length > 0 && `${regularShakes.length} originals`,
    blissCount > 0 && `${blissCount} premium bliss`,
    maltShakes.length > 0 && 'malt',
  ].filter(Boolean).join(' · ');

  return (
    <div className="min-h-screen flex flex-col" style={{ backgroundColor: 'var(--vanilla-malt)' }}>
      <Seo
        title="Milkshake Delivery & Hand-Spun Shakes | Flavor Isle, Smiths Grove KY"
        description={`Milkshake delivery near I-65 Exit 38 and Bowling Green: ${totalFlavors} hand-spun flavors, real-fruit shakes, malts and premium Bliss builds, delivered by our own crew within 5 miles. Order at flavor-isle.com.`}
        ogTitle="Milkshake Delivery & Hand-Spun Shakes — Flavor Isle"
        ogDescription={`Thick, hand-spun milkshakes with real fruit — ${totalFlavors} flavors from chocolate and peanut butter to real-fruit strawberry and cherry. Delivered locally or ready at the walk-up window.`}
        ogImage="https://base44.app/api/apps/6a95fe085a23d5fd44d8cc53/files/mp/public/6a95fe085a23d5fd44d8cc53/e26ad9c1c_card-milkshakes.png"
        ogImageAlt="Flavor Isle milkshake share card with real-fruit shake"
      />
      <Navbar />
      {/* A Find Smashie winner who chose the free milkshake lands here — the
          banner confirms their shake is waiting (it only shows while the prize
          is genuinely unused). */}
      <FindSmashieFreeShakeBanner />
      <CartDrawer />

      {/* Hero */}
      <section className="relative overflow-hidden bg-obsidian-roast px-4 sm:px-6 pt-20 pb-16 text-center">
        <div className="absolute inset-0" style={{
          backgroundImage: `radial-gradient(circle at 15% 50%, rgba(204,51,0,0.3) 0%, transparent 50%), radial-gradient(circle at 85% 30%, rgba(0,51,102,0.4) 0%, transparent 50%)`
        }} />
        <div className="relative z-10 max-w-3xl mx-auto">
          <div className="inline-flex items-center gap-2 bg-white/5 border border-white/15 text-[#4EE3C8] px-4 py-2 rounded-full text-xs font-heading uppercase tracking-widest mb-8">
            Hand-Spun Shakes
          </div>
          <h1 className="font-heading leading-none mb-4 whitespace-nowrap">
            <span className="text-5xl sm:text-7xl md:text-8xl text-white">SHAKE </span>
            <span className="text-5xl sm:text-7xl md:text-8xl" style={{ color: '#4EE3C8' }}>ISLE</span>
          </h1>
          <p className="text-gray-300 text-lg mb-3">
            <span className="text-white font-semibold">{totalFlavors} flavors</span>, your size, your base.
          </p>
          <p className="text-[#4EE3C8] text-xs font-heading uppercase tracking-widest mb-3">{heroBreakdown}</p>
          <p className="text-gray-400 text-sm mb-8">
            Pick a flavor, then make it large or small — add another flavor for a twist.
          </p>
          <div className="inline-flex items-center gap-2 text-gray-400 text-xs font-heading uppercase tracking-widest">
            <span>from {regularShakes.length > 0 ? `$${getFromPrice(regularShakes[0])}` : '—'}</span>
            <span className="text-gray-600">•</span>
            <span>Scroll to explore</span>
          </div>
          <Link
            to="/menu"
            className="inline-flex items-center gap-1.5 mt-6 text-white/80 hover:text-white text-xs font-heading uppercase tracking-widest transition-colors"
          >
            <ArrowRight size={12} className="rotate-180" /> Back to Menu
          </Link>
        </div>
      </section>

      {/* Under the hero, above Pick Your Flavor. */}
      <section className="max-w-5xl mx-auto px-4 sm:px-6 pt-10">
        <h2 className="font-heading text-2xl sm:text-3xl text-obsidian-roast mb-3">Best Milkshakes in Kentucky — Shake Isle</h2>
        <p className="text-muted-foreground leading-relaxed">
          The best milkshakes in Kentucky, hand-spun to order. Milkshakes near Glasgow, Bowling Green, Cave City, Scottsville, Brownsville and Westmoreland, TN — 15 to 40 minutes from the Exit 38 door.
        </p>
      </section>

      {/* Allergy note — sits above the flavors so the shared-equipment warning
          is read before a shake is ever built. */}
      <AllergyNote />

      {/* Flavor grid */}
      <section className="py-16 px-4 sm:px-6">
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-10">
            <p className="text-patina-mint font-heading text-xs uppercase tracking-widest mb-2">Pick Your Flavor</p>
            <h2 className="font-heading text-3xl sm:text-4xl text-obsidian-roast">EVERY SHAKE WE MAKE</h2>
            {/* Flavor pills carry − / + zones — spell out what they do before
                the customer starts tapping, on every device. */}
            <FlavorAmountLegend className="mt-4" />
          </div>

          {loading ? (
            <div className="text-center py-16 text-muted-foreground">
              <div className="w-10 h-10 border-4 border-gray-200 rounded-full animate-spin mx-auto mb-4" style={{ borderTopColor: 'var(--midnight-cherry)' }} />
              <p className="font-heading">Loading flavors…</p>
            </div>
          ) : regularShakes.length === 0 ? (
            <div className="text-center py-16 text-muted-foreground">
              <p className="font-heading">No flavors available right now.</p>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
              {regularShakes.map((shake) => {
                const name = flavorNameFromItem(shake.name);
                const emoji = flavorEmojiByName(name);
                const soldOut = shake.is_available === false;
                // The picture is Square's own photo for that flavor. Flavors
                // without one in Square keep their emoji so the grid stays even.
                const photo = shake.image_url_opt || shake.image_url;
                return (
                  <button
                    key={shake.id}
                    onClick={() => !soldOut && openCustomizer(shake)}
                    disabled={soldOut}
                    className={`card-diner overflow-hidden p-0 text-center group flex flex-col items-center relative ${
                      soldOut ? 'opacity-60 cursor-not-allowed' : ''
                    }`}
                  >
                    {soldOut && (
                      <span className="absolute z-10 top-2 right-2 bg-obsidian-roast text-white text-[10px] font-heading px-2 py-0.5 rounded-full uppercase tracking-wider">
                        Sold Out
                      </span>
                    )}
                    <div className="w-full h-28 overflow-hidden flex items-center justify-center bg-gradient-to-br from-amber-50 to-orange-100">
                      {photo ? (
                        <img
                          src={optimizedImageUrl(photo, 500, 500)}
                          alt={name}
                          width="500"
                          height="500"
                          loading="lazy"
                          decoding="async"
                          className={`w-full h-full object-cover transition-transform duration-500 group-hover:scale-105 ${soldOut ? 'grayscale' : ''}`}
                        />
                      ) : (
                        <span className={`text-4xl group-hover:scale-110 transition-transform ${soldOut ? 'grayscale' : ''}`}>{emoji}</span>
                      )}
                    </div>
                    <div className="p-4 pt-3 flex flex-col items-center w-full flex-1">
                      <p className="font-heading text-obsidian-roast text-base leading-tight">{name}</p>
                      <p className="text-xs text-muted-foreground mt-1.5">from ${getFromPrice(shake)}</p>
                      <span className={`mt-auto inline-flex items-center gap-1.5 text-xs font-heading px-3 py-1.5 rounded-full ${
                        soldOut ? 'bg-muted text-muted-foreground' : 'bg-patina-mint text-white'
                      }`}>
                        {soldOut ? 'Sold Out' : <><Plus size={12} /> Customize</>}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* Malt Milkshakes */}
      <MaltShakesSection
        maltShakes={maltShakes}
        getFromPrice={getFromPrice}
        onSelect={openCustomizer}
      />

      {/* Premium Bliss Shakes */}
      <section className="py-16 px-4 sm:px-6 bg-gradient-to-b from-vanilla-malt to-amber-50/40">
        <PremiumShakesSection autoOpenId={blissId} />
      </section>

      {/* CTA — heading */}
      <section className="py-16 px-4 sm:px-6 bg-obsidian-roast">
        <div className="max-w-2xl mx-auto text-center">
          <h2 className="font-heading text-3xl sm:text-4xl text-white leading-tight whitespace-nowrap">
            Your shake. <span style={{ color: '#4EE3C8' }}>Your way.</span>
          </h2>
        </div>
      </section>

      <ShakeIsleStory
        originals={loading ? null : regularShakes.length}
        bliss={loading ? null : blissCount}
      />

      {/* Delivery questions, answered with live radius, fees and hours. */}
      <ShakeDeliveryFaq totalFlavors={totalFlavors} fromPrice={fromPrice} />

      {/* CTA — closing line + cart */}
      <section className="py-16 px-4 sm:px-6 bg-obsidian-roast">
        <div className="max-w-2xl mx-auto text-center">
          <p className="text-gray-400 mb-8 text-sm leading-relaxed">
            Small or large. One flavor or three.<br />
            <span className="text-white font-semibold">Mix it however you like.</span>
          </p>
          <div className="flex flex-wrap items-center justify-center gap-4">
            <button
              onClick={() => setIsCartOpen(true)}
              className="btn-cherry chrome-hover inline-flex items-center gap-2 px-8 py-4 font-heading text-sm"
            >
              <ShoppingBag size={16} /> View Bag
            </button>
            <Link
              to="/menu"
              className="btn-mint chrome-hover inline-flex items-center gap-2 px-8 py-4 font-heading text-sm"
            >
              <ArrowRight size={16} /> Browse Full Menu
            </Link>
          </div>
        </div>
      </section>

      <FindSmashiePromo />

      <Footer />

      <ShakeCustomizer
        open={!!activeShake}
        onClose={closeCustomizer}
        shakeItem={activeShake}
      />
    </div>
  );
}