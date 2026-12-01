import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Clock, MapPin, Utensils, ShoppingBag, Bike, HelpCircle, Car, Newspaper } from 'lucide-react';
import { useCart } from '@/context/CartContext';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import FindSmashieClueChip from '@/components/findSmashie/FindSmashieClueChip';
import CartDrawer from '@/components/CartDrawer';
import usePullToRefresh from '@/hooks/usePullToRefresh';
import PullRefreshIndicator from '@/components/PullRefreshIndicator';
import useLiveStatus from '@/hooks/useLiveStatus';
import FullBleedHero from '@/components/cinematic/FullBleedHero';
import { optimizedImageUrl } from '@/lib/utils';
import FanFavoritesSection from '@/components/FanFavoritesSection';
import { base44 } from '@/api/base44Client';
import { getFanFavorites, getMenuItems } from '@/lib/menuCache';
import Seo from '@/components/Seo';
import HomeStructuredData from '@/components/schema/HomeStructuredData';
import MenuStructuredData from '@/components/schema/MenuStructuredData';
import { getMenuSetting } from '@/lib/menuSettings';
import { itemCategoryKey, sortCategories, sortItemsInCategory } from '@/lib/menuCategory';
import { computeDoorState } from '@/lib/storeState';


import DailySpecialsSection from '@/components/DailySpecialsSection';
import MerchPromo from '@/components/MerchPromo';
import HomePromoStrip from '@/components/HomePromoStrip';
import HomeReviews from '@/components/home/HomeReviews';
import RewardsBand from '@/components/home/RewardsBand';
import EarlyCloseNotice from '@/components/EarlyCloseNotice';
import useBusinessHours from '@/hooks/useBusinessHours';
import { hoursSummary } from '@/lib/businessHours';
import ExpressPickupStrip from '@/components/ExpressPickupStrip';
import HeritageBadges from '@/components/HeritageBadges';
import KentuckyTourismBadge from '@/components/KentuckyTourismBadge';
import StickyOrderBar from '@/components/StickyOrderBar';
import FindSmashiePromo from '@/components/findSmashie/FindSmashiePromo';
import TravelerMode from '@/components/travel/TravelerMode';

// Issue #345, item 1 — the hero photo, stored in this app's own public storage.
const HERO_PHOTO = 'https://base44.app/api/apps/6a3d84f2fe4ae4efe7f629bf/files/mp/public/6a3d84f2fe4ae4efe7f629bf/2a5022ac2_hero-345.jpg';

export default function Home() {
  const { setOrderType } = useCart();
  const { deliveryEnabled } = useLiveStatus();
  const navigate = useNavigate();
  const businessHours = useBusinessHours();
  const { pull, refreshing } = usePullToRefresh(() => window.location.reload());
  const [menuItems, setMenuItems] = useState([]);
  const [menuSchemaRows, setMenuSchemaRows] = useState([]);
  const [menuRenames, setMenuRenames] = useState({});
  const [shakeRank, setShakeRank] = useState(null);
  const [storeSetting, setStoreSetting] = useState(null);

  // Load visible menu items so the Fan Favorites rail can show the real
  // top-10 best-sellers stamped by the refreshFanFavorites backend function.
  useEffect(() => {
    let active = true;
    const load = async () => {
      for (let attempt = 0; attempt < 3 && active; attempt++) {
        try {
          const [data, snapshots] = await Promise.all([
            getFanFavorites(),
            base44.entities.FanFavoriteSnapshot.list('-computed_at', 1),
          ]);
          const visible = (data || []).filter((i) => !i.is_hidden);
          if (!visible.length && attempt < 2) throw new Error('Fan Favorites read returned empty');
          if (active) {
            setMenuItems(visible);
            setShakeRank(snapshots?.[0]?.shake_rank || null);
          }
          return;
        } catch (error) {
          console.error(`Fan Favorites load failed (attempt ${attempt + 1}/3):`, error);
          if (attempt < 2) await new Promise((resolve) => setTimeout(resolve, 300 * (attempt + 1)));
        }
      }
    };
    load();
    return () => { active = false; };
  }, []);

  // Menu rows for the page's Menu JSON-LD (the Restaurant block lives in
  // index.html and is kept fresh by the global RestaurantSchema component).
  useEffect(() => {
    let active = true;
    Promise.all([
      getMenuItems(),
      getMenuSetting().catch(() => ({})),
    ]).then(([allItems, setting]) => {
      if (!active) return;
      const hidden = new Set(setting?.hidden_categories || []);
      const grouped = new Map();
      for (const item of (allItems || []).filter((entry) => !entry.is_hidden)) {
        const key = itemCategoryKey(item);
        if (hidden.has(key)) continue;
        if (!grouped.has(key)) grouped.set(key, []);
        grouped.get(key).push(item);
      }
      setMenuSchemaRows(sortCategories([...grouped.keys()], setting?.category_sort_order || [])
        .map((key) => ({
          key,
          items: sortItemsInCategory(grouped.get(key), setting?.category_item_order?.[key] || []),
        })));
      setMenuRenames(setting?.category_renames || {});
      setStoreSetting(setting || null);
    }).catch(() => {});
    return () => { active = false; };
  }, []);

  const handleOrder = (type) => {
    setOrderType(type);
    navigate('/menu');
  };

  // Issue #345, item 5 — the hero's status line answers "are you open right now?"
  // from the real door hours in MenuSetting, never from the 8 AM order-ahead flag.
  const door = storeSetting ? computeDoorState(storeSetting) : null;
  const heroMetaLine = !door
    ? ''
    : door.open
      ? (door.allDay || !door.closesToday ? 'Open now' : `Open until ${door.closesToday}`)
      : door.beforeOpen
        /* The doors-open time lives in the top status bar, not here. */
        ? `Closes ${door.closesToday}`
        : `Closed${door.nextOpen ? ` · opens ${door.nextOpen} ${door.nextOpenWhen}` : ''}`;

  return (
    <div className="min-h-screen" style={{ backgroundColor: 'var(--vanilla-malt)' }}>
      <Seo
        path="/"
        title="Flavor Isle | Burgers & Shakes Near I-65 Exit 38, Smiths Grove"
        description="Food near me, solved: build-your-own hand-patted burgers, chuckwagons, tenderloins, chicken, 15 sides and 29 milkshake flavors at I-65 Exit 38 in Smiths Grove, KY since 1964. Order online for pickup."
        ogTitle="Flavor Isle | Burgers, Chicken & 29 Milkshakes, I-65 Exit 38"
        ogDescription="Build-your-own hand-patted burgers, chuckwagons, tenderloins, chicken, 15 sides and 29 milkshake flavors at I-65 Exit 38 in Smiths Grove, KY since 1964. Order online for pickup."
        ogImage="https://media.base44.com/images/public/6a3d84f2fe4ae4efe7f629bf/1503a227d_IMG_0428.jpg"
        ogImageAlt="Flavor Isle burgers & shakes storefront in Smiths Grove, KY"
      />
      <HomeStructuredData hours={businessHours} />
      <MenuStructuredData rows={menuSchemaRows} renames={menuRenames} />
      <PullRefreshIndicator pull={pull} refreshing={refreshing} />
      <Navbar />
      <CartDrawer />

      {/* ── COMMUNITY NEWS LINK (small, top of page) ── */}
      <div className="bg-vanilla-malt border-b border-midnight-cherry/15">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          {/* Same two-column rhythm as the status lines above: the icon sits in
              the logo's column and the words start flush under the wordmark. */}
          <Link
            to="/community-news"
            className="grid grid-cols-[0.875rem_1fr] sm:grid-cols-[3.5rem_1fr] items-center gap-x-2 pb-1 text-xs sm:text-sm font-heading uppercase tracking-widest leading-none text-midnight-cherry hover:text-obsidian-roast transition-colors"
          >
            <Newspaper size={14} className="justify-self-center" aria-hidden="true" />
            <span className="flex items-center gap-2 flex-wrap">
              <span>Community News</span>
              <span className="hidden sm:inline font-body normal-case tracking-normal text-muted-foreground">&mdash; what&rsquo;s happening at the Isle</span>
              <ArrowRight size={14} aria-hidden="true" />
            </span>
          </Link>
        </div>
      </div>

      <EarlyCloseNotice />

      {/* ── HERO — one full-bleed photo, copy over the fade (issue #345) ── */}
      <FullBleedHero
        imageUrl={HERO_PHOTO}
        heading="Best Burgers and Milkshakes in Kentucky"
        subheading="Build-Your-Own Burgers, Chuckwagons, Tenderloins and 29 Milkshakes"
        ctaLabel="Order online"
        ctaTo="/menu"
        tagline="Best Burgers and Milkshakes in Smiths Grove"
        metaLine={heroMetaLine}
      />

      {/* ── FIND SMASHIE (Halloween hide & seek promo) ── */}
      <FindSmashiePromo />

      {/* Issue #341 — traveler strip, shown only to a visitor plausibly out of town */}
      <TravelerMode compact requireOutOfTown />

      <ExpressPickupStrip />

      {(menuItems.length > 0 || shakeRank) && (
        <section className="py-10 px-4 sm:px-6">
          <div className="max-w-7xl mx-auto">
            <FanFavoritesSection items={menuItems} shakeRank={shakeRank} />
          </div>
        </section>
      )}

      {/* ── STAR REWARDS (compact band, sitting between the top 10 and Find Us) ── */}
      <RewardsBand />

      {/* ── FIND US — one box: photo, the I-65 approach, address, hours and the FAQ ask ── */}
      <section className="py-20 bg-patina-mint/10 px-4 sm:px-6 fall26-section">
        <div className="max-w-6xl mx-auto">
          <div className="card-diner overflow-hidden grid grid-cols-1 md:grid-cols-2 items-stretch">
            {/* Storefront photo */}
            <div className="relative min-h-[300px] md:min-h-full">
              <img
                src={optimizedImageUrl('https://media.base44.com/images/public/6a3d84f2fe4ae4efe7f629bf/efc9b941c_flavorislebuilding.png', 800, 600)}
                alt="Flavor Isle storefront in Smiths Grove, KY"
                width="800"
                height="600"
                loading="lazy"
                decoding="async"
                className="absolute inset-0 w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent" />
              <div className="absolute inset-x-0 bottom-0 p-6">
                <p className="font-heading text-xl text-white drop-shadow-lg">FLAVOR ISLE</p>
                <p className="text-sm text-white/90 drop-shadow">Smiths Grove, KY · Est. 1964</p>
                <div className="mt-4">
                  <KentuckyTourismBadge />
                </div>
              </div>
            </div>

            {/* How to get here, when we're open, and the FAQ ask — one column */}
            <div className="p-6 sm:p-8 flex flex-col justify-center">
              <div className="inline-flex items-center gap-2 text-midnight-cherry font-heading text-xs tracking-widest uppercase mb-2">
                <Car size={14} /> I-65 Exit 38 · Smiths Grove, KY
              </div>
              <h2 className="font-heading text-3xl text-obsidian-roast leading-tight">You're Closer Than You Think</h2>
              <p className="text-sm text-muted-foreground mt-3 leading-relaxed">
                Whether you're a local craving a hand-patted burger or an I-65 traveler heading to Mammoth Cave or the Corvette Museum, we're right off the interstate — 0.7 mi, about 2 minutes from Exit 38.{' '}
                <Link to="/smiths-grove" className="text-midnight-cherry font-semibold hover:underline underline-offset-4">
                  More about Flavor Isle in Smiths Grove
                </Link>
              </p>
              <p className="text-sm text-muted-foreground mt-3 leading-relaxed">
                Heading to the caves? Here is the{' '}
                <Link to="/mammoth-cave-dining" className="text-midnight-cherry font-semibold hover:underline underline-offset-4">
                  diner near Mammoth Cave
                </Link>
                .
              </p>

              <div className="space-y-4 mt-5 text-muted-foreground">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 bg-midnight-cherry/10 rounded-full flex items-center justify-center flex-shrink-0">
                    <MapPin size={18} className="text-midnight-cherry" />
                  </div>
                  <div>
                    <p className="font-semibold text-obsidian-roast">103 N Main St, Smiths Grove</p>
                    <p className="text-sm">Smiths Grove, KY 42171 · 0.7 mi / ~2 min from I-65</p>
                    <a
                      href="https://maps.google.com/?q=103+N+Main+St+Smiths+Grove+KY+42171"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-heading text-midnight-cherry mt-1 hover:underline"
                    >
                      Get Directions <ArrowRight size={12} />
                    </a>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 bg-midnight-cherry/10 rounded-full flex items-center justify-center flex-shrink-0">
                    <Clock size={18} className="text-midnight-cherry" />
                  </div>
                  <div>
                    <p className="font-semibold text-obsidian-roast">Hours</p>
                    <p className="text-sm">{hoursSummary(businessHours)}</p>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap gap-3 mt-6">
                <Link to="/i65-exit-38" className="btn-mint chrome-hover inline-flex items-center gap-2 px-6 py-3 text-sm font-heading">
                  Plan Your Stop <ArrowRight size={16} />
                </Link>
                <Link to="/menu" className="btn-cherry chrome-hover inline-flex items-center gap-2 px-6 py-3 text-sm font-heading">
                  Order for Pickup <ArrowRight size={16} />
                </Link>
              </div>

              <div className="mt-6 pt-5 border-t border-border flex items-center gap-3">
                <div className="w-10 h-10 bg-midnight-cherry/10 rounded-xl flex items-center justify-center flex-shrink-0">
                  <HelpCircle size={20} className="text-midnight-cherry" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-heading text-obsidian-roast">Frequently asked questions</p>
                  <p className="text-xs text-muted-foreground">Hours, allergens, ordering, pickup {deliveryEnabled ? '& delivery' : '& dine-in'}.</p>
                </div>
                <Link to="/faq" className="inline-flex items-center gap-1 text-sm font-heading text-midnight-cherry hover:underline flex-shrink-0">
                  View FAQs <ArrowRight size={14} />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      <HomePromoStrip />

      {/* ── REVIEWS (one block: three outside reviews + link to the wall) ── */}
      <HomeReviews />

      <HeritageBadges />

      {/* ── TASTY THREADS MERCH ── */}
      <MerchPromo />

      {/* ── DAILY SPECIALS ── */}
      <DailySpecialsSection />

      <StickyOrderBar />

      <FindSmashieClueChip />
      <Footer />
    </div>);

}