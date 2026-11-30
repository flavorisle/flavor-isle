import React, { useEffect } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import { ArrowRight, Clock } from 'lucide-react';
import { useCart } from '@/context/CartContext';
import { base44 } from '@/api/base44Client';
import useLiveStatus from '@/hooks/useLiveStatus';
import useBusinessHours from '@/hooks/useBusinessHours';
import { DAY_KEYS, formatTime12 } from '@/lib/businessHours';
import { pickupQuote, deliveryQuote } from '@/lib/waitQuote';
import OrderLoyaltySection from '@/components/order/OrderLoyaltySection';
import Seo from '@/components/Seo';
import OnDutyNow from '@/components/OnDutyNow';
import { ORDER_TYPE_IMAGES } from '@/lib/orderTypeImages';
import TicketCard from '@/components/ui/TicketCard';
import KitchenNow from '@/components/KitchenNow';
import HappyHourCountdown from '@/components/HappyHourCountdown';

// Dedicated order-start landing page — the destination URL to list on the
// Google Business Profile "Food ordering" / "Order online" link so customers
// who tap it from Google Maps/Search land on a focused, conversion-first
// page instead of the full home page.
export default function Order() {
  const { setOrderType } = useCart();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const source = params.get('source') || 'google';
  const { level, waitMin, deliveryEnabled, isClosed, closingSoon, closeTime, preOpen, minutesUntilOpen, openTime } = useLiveStatus();
  const businessHours = useBusinessHours();

  // Before the store opens for pickup, show "from {open}" instead of a minute
  // estimate so guests pre-ordering ahead know pickup starts at opening.
  const orderNow = new Date();
  const orderDayKey = DAY_KEYS[(orderNow.getDay() + 6) % 7];
  const orderTodayHours = businessHours?.[orderDayKey] || {};
  const beforeStoreOpen = !orderTodayHours.closed && orderTodayHours.open && (() => {
    const [oh, om] = orderTodayHours.open.split(':').map(Number);
    const so = new Date(orderNow); so.setHours(oh, om, 0, 0);
    return orderNow < so;
  })();
  const openFromLabel = beforeStoreOpen ? `from ${formatTime12(orderTodayHours.open)}` : null;

  useEffect(() => {
    base44.analytics.track({ eventName: 'order_landing_viewed', properties: { source } });
  }, [source]);

  const OPTIONS = [
    { id: 'pickup', label: 'Pickup', time: openFromLabel || pickupQuote(waitMin), art: ORDER_TYPE_IMAGES.pickup, blurb: 'Grab it hot off the grill.' },
    { id: 'dine_in', label: 'Dine-In', time: openFromLabel || 'Seat yourself', art: ORDER_TYPE_IMAGES.dine_in, blurb: 'Pull up a seat and dig in.' },
    // Issue #309: the Delivery card is not rendered while delivery is paused.
    ...(deliveryEnabled ? [{ id: 'delivery', label: 'Delivery', time: openFromLabel || deliveryQuote(waitMin), art: ORDER_TYPE_IMAGES.delivery, blurb: 'We bring it to your door.' }] : []),
  ];

  const start = (type) => {
    base44.analytics.track({ eventName: 'start_order_clicked', properties: { order_type: type, source } });
    setOrderType(type);
    navigate('/menu');
  };

  return (
    <div className="min-h-screen bg-vanilla-malt flex flex-col">
      <Seo
        path="/order"
        title="Flavor Isle Online Ordering — Pickup, Curbside & Delivery"
        description="Order Flavor Isle online in about a minute: hand-patted burgers, real-fruit milkshakes and hot sides. Pickup, curbside, delivery or dine-in in Smiths Grove."
      />
      <div className="flex-1 max-w-3xl mx-auto w-full px-4 sm:px-6 py-10 sm:py-16">
        {/* Issue #340 — what the grill is doing right now, and the Happy Hour clock */}
        <KitchenNow />
        <div className="mb-8 text-center empty:hidden">
          <HappyHourCountdown />
        </div>

        <div className="text-center mb-8">
          <p className="font-heading text-midnight-cherry text-sm tracking-[0.3em] mb-2">FLAVOR ISLE</p>
          <h1 className="font-heading text-4xl sm:text-5xl text-obsidian-roast leading-tight">Order Online</h1>
          <p className="text-muted-foreground mt-3 text-base">
            Hand-patted burgers, shakes & more — fired up fresh. Pick how you want it and we'll get it started.
          </p>
        </div>

        {/* Live status — driven by the kitchen busyness backend */}
        <div className="flex items-center justify-center gap-2 mb-8 flex-wrap">
          <span className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-semibold ${
            isClosed ? 'bg-red-100 text-red-700' : 'bg-green-100 text-green-700'
          }`}>
            <Clock size={14} />
            {isClosed ? 'Closed right now' : (level?.level || 'Open')}
          </span>
          {!isClosed && waitMin > 0 && (
            <span className="text-sm text-muted-foreground">~{waitMin} min wait</span>
          )}
          {closingSoon && closeTime && (
            <span className="text-sm font-semibold text-midnight-cherry">Closing soon · {closeTime}</span>
          )}
        </div>

        <OnDutyNow open={!isClosed} variant="inline" />

        {/* Order type cards */}
        <div className="grid gap-4">
          {OPTIONS.map(({ id, label, time, art, blurb }) => (
            <TicketCard
              key={id}
              onClick={() => start(id)}
              title={label}
              price={time}
              subtitle={blurb}
              className="tap-44 group"
              leading={
                <div className="w-14 h-14 flex items-center justify-center flex-shrink-0">
                  <img src={art} alt={`Smashie ${label}`} width={52} height={52} className="w-[52px] h-[52px] object-contain" loading="lazy" />
                </div>
              }
            >
              <ArrowRight size={20} className="text-muted-foreground group-hover:text-midnight-cherry group-hover:translate-x-1 transition-all" />
            </TicketCard>
          ))}
        </div>
        {/* Star Rewards — live balance + stars earned on recent orders */}
        <OrderLoyaltySection />

        {/* What to expect — links to the full guide with a live wait preview */}
        <Link
          to="/what-to-expect"
          className="mt-8 block rounded-2xl border-2 border-patina-mint/20 bg-white/70 p-5 hover:border-midnight-cherry/40 transition-colors group"
        >
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Clock size={18} className="text-midnight-cherry" />
              <h3 className="font-heading text-lg text-obsidian-roast">What to Expect</h3>
            </div>
            <ArrowRight size={18} className="text-muted-foreground group-hover:text-midnight-cherry group-hover:translate-x-1 transition-all" />
          </div>
          <p className="text-sm text-muted-foreground mt-2">
            {isClosed
              ? "We're closed right now — see our hours and busy times."
              : preOpen
                ? `Opening in ${minutesUntilOpen} min${openTime ? ` (${openTime})` : ''} — order ahead and we'll start cooking as soon as the grill's on.`
                : `Current wait: ~${waitMin || 20} min · ${level?.level || 'Running Smooth'}. Tap to see today's busy times and plan ahead.`}
          </p>
        </Link>

        <p className="text-center text-xs text-muted-foreground mt-8">
          Ordered through Google? You're in the right place — tap an option above to start.
        </p>
      </div>
    </div>
  );
}