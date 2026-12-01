import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Lock, Clock, ArrowRight, ShoppingBag } from 'lucide-react';
import useLiveStatus from '@/hooks/useLiveStatus';
import useCrewOnDuty from '@/hooks/useCrewOnDuty';
import KitchenStatusDetails from '@/components/KitchenStatusDetails';

// Issue #345, item 4 — the crew clocked in right now, as the bar's first line.
// Renders nothing when nobody is clocked in, the answer is stale, or the doors
// are shut, so the line simply disappears.
function CrewLine({ names }) {
  if (!names || names.length === 0) return null;
  return (
    <div className="flex items-center gap-2 flex-wrap mb-0.5">
      <p className="font-heading text-[13px] uppercase tracking-widest text-midnight-cherry m-0">
        On the floor right now
      </p>
      <p className="text-sm font-semibold m-0">{names.join(' · ')}</p>
    </div>
  );
}

// Colored status dot per live busyness level.
const DOT = {
  'Running Smooth': 'bg-green-500',
  'A Little Busy': 'bg-yellow-400',
  Busy: 'bg-orange-400',
  Slammed: 'bg-red-500',
};

// Dynamic CTA copy that shifts by kitchen load — the "Level + dynamic CTA"
// treatment so guests get a nudge calibrated to the current wait. The minute
// count is filled from the live backend estimate so it always matches the
// wait time shown next to the level name.
const CTA_BY_LEVEL = {
  'Running Smooth': 'Order now — no wait',
  'A Little Busy': 'Order ahead',
  Busy: 'Order ahead',
  Slammed: 'Order ahead',
};

// Live kitchen status, rendered inside the site header directly under the logo
// row. It carries no band of its own: the nav supplies the background and the
// scroll state, so the status reads as part of the header. A single source of
// truth for how busy the kitchen is right now, with a dynamic order CTA, a
// "closing soon" urgency state in the last hour, and a "Closed" state after
// hours or during an admin closure.
export default function LiveStatusBar() {
  const {
    loading,
    isClosed,
    adminOverride,
    closingSoon,
    preOpen,
    minutesUntilOpen,
    openTime,
    level,
    wait,
    activeCount,
    orderingEnabled,
    minutesUntilClose,
    closeTime,
    closureMessage,
    door,
  } = useLiveStatus();
  const crew = useCrewOnDuty(!!door?.open);
  const location = useLocation();

  // Tasty Threads (Printful) ships on demand 24/7 — the kitchen hours/closure
  // status doesn't apply to merch, so merch routes get their own always-open
  // bar instead of the "Closed" / busyness messaging.
  if (location.pathname.startsWith('/merch')) {
    return (
      <div className="col-span-3 py-2 bg-patina-mint text-white">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <ShoppingBag size={16} className="flex-shrink-0" />
            <p className="text-sm font-heading uppercase tracking-wide truncate">
              Tasty Threads · Ships on demand 24/7
            </p>
          </div>
          <Link
            to="/merch"
            className="tap-44 inline-flex items-center gap-1.5 bg-smashie-yellow text-obsidian-roast px-4 rounded-full text-xs font-heading uppercase tracking-wide chrome-hover"
          >
            Shop Now <ArrowRight size={13} />
          </Link>
        </div>
      </div>
    );
  }

  // ── Shut to customers, but this viewer is an admin who may still order ──
  if (adminOverride) {
    return (
      <div className="col-span-3 py-2 bg-patina-mint/10 text-obsidian-roast">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-start gap-2.5 min-w-0">
            <Lock size={16} className="flex-shrink-0 mt-0.5" />
            <p aria-live="polite" className="text-sm font-heading uppercase tracking-wide">
              Closed to customers{closureMessage ? ` · ${closureMessage}` : ''} — admin account can still order
            </p>
          </div>
          <Link
            to="/menu"
            className="tap-44 hidden items-center gap-1.5 bg-midnight-cherry text-white px-4 rounded-full text-xs font-heading uppercase tracking-wide chrome-hover md:inline-flex"
          >
            Order anyway <ArrowRight size={13} />
          </Link>
        </div>
      </div>
    );
  }

  // ── Closed (after hours or admin closure) ──
  if (isClosed) {
    return (
      <div className="col-span-3 py-2 bg-gray-100 text-gray-700">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-start gap-2.5 min-w-0">
            <Lock size={16} className="flex-shrink-0 mt-0.5" />
            {/* No truncation here: the closed message is admin-authored and can
                run long, so it wraps to as many lines as it needs. */}
            <div aria-live="polite">
              <p className="text-sm font-heading uppercase tracking-wide">
                Closed{closureMessage ? ` · ${closureMessage}` : ''}
              </p>
              <p className="text-xs sm:text-sm">Online ordering opens back up before we open for pickup.</p>
            </div>
          </div>
          <Link
            to="/contact"
            className="text-xs font-heading uppercase tracking-wide text-gray-700 hover:text-obsidian-roast transition-colors tap-44 inline-flex items-center"
          >
            See hours
          </Link>
        </div>
      </div>
    );
  }

  // ── Closing soon (within 60 min of today's close) ──
  if (closingSoon) {
    return (
      <div className="col-span-3 py-2 bg-smashie-yellow text-obsidian-roast">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0 flex-1" aria-live="polite">
            <CrewLine names={crew} />
            <div className="flex items-center gap-2.5">
              <Clock size={16} className="flex-shrink-0" />
              <p className="text-sm font-heading uppercase tracking-wide">
                Closing soon{closeTime ? ` · closes ${closeTime}` : ''}{minutesUntilClose != null ? ` · ${minutesUntilClose} min` : ''}
                {level?.level ? ` · ${level.level}` : ''}
              </p>
            </div>
            <KitchenStatusDetails activeCount={activeCount} wait={wait} loading={loading} />
          </div>
          {orderingEnabled ? (
            <Link
              to="/menu"
              className="tap-44 hidden flex-shrink-0 items-center justify-center gap-1.5 bg-midnight-cherry text-white px-4 rounded-full text-xs font-heading uppercase tracking-wide chrome-hover md:inline-flex"
            >
              Order Now <ArrowRight size={13} />
            </Link>
          ) : (
            <span className="text-xs font-heading uppercase tracking-wide opacity-70">Ordering paused</span>
          )}
        </div>
      </div>
    );
  }

  // Door hours, kitchen details and the order action share this header block.
  // There is no separate kitchen strip below the home hero.
  if (preOpen) {
    return (
      <div className="col-span-3 py-2 bg-patina-mint/10 text-obsidian-roast">
        <div>
          <CrewLine names={crew} />
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <Clock size={16} className="flex-shrink-0" />
              <div aria-live="polite">
                <p className="text-sm font-heading uppercase tracking-wide">
                  Doors open {openTime || 'soon'}
                  {minutesUntilOpen != null ? ` · in ${minutesUntilOpen} min` : ''}
                </p>
                {orderingEnabled && <p className="text-xs sm:text-sm text-muted-foreground">Order ahead now</p>}
              </div>
            </div>
            {orderingEnabled ? (
              <Link
                to="/menu"
                className="tap-44 hidden flex-shrink-0 items-center gap-1.5 bg-midnight-cherry text-white px-4 rounded-full text-xs font-heading uppercase tracking-wide chrome-hover md:inline-flex"
              >
                Order Now <ArrowRight size={13} />
              </Link>
            ) : (
              <span className="flex-shrink-0 text-xs font-heading uppercase tracking-wide opacity-70">Ordering paused</span>
            )}
          </div>
        </div>
      </div>
    );
  }

  // ── Loading ──
  if (loading || !level) {
    return (
      <div className="col-span-3 py-2 text-muted-foreground">
        <div className="flex items-center gap-2.5">
          <span className="w-2.5 h-2.5 rounded-full bg-gray-300 animate-pulse" />
          <p className="text-sm font-heading uppercase tracking-wide">Checking kitchen status…</p>
        </div>
      </div>
    );
  }

  // ── Live busyness level ──
  const dot = DOT[level.level] || 'bg-gray-300';
  const baseCta = CTA_BY_LEVEL[level.level] || 'Order Now';
  // Append the live wait estimate (when the kitchen is busy) so the CTA's
  // minute count matches the wait shown next to the level name.
  const cta = baseCta === 'Order ahead' && wait
    ? `Order ahead — ${wait}`
    : baseCta;

  return (
    <div className="min-w-0 text-obsidian-roast">
      <div className="flex items-end justify-between gap-2">
        <div className="min-w-0 flex-1" aria-live="polite">
          {/* Zero-height icon holders keep font metrics in charge of row spacing. */}
          <div className="site-header-copy items-stretch">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
              <span className="-ml-14 flex h-0 w-12 flex-shrink-0 items-center justify-center" aria-hidden="true">
                <span className={`w-2.5 h-2.5 rounded-full animate-pulse ${dot}`} />
              </span>
              <p className="site-header-line text-sm font-heading uppercase tracking-wide">{level.level}</p>
              {/* The crew sits on the level's own line; their names drop to the
                  line underneath so the header stays two rows tall. */}
              {crew.length > 0 && (
                <p className="site-header-line text-[13px] font-heading uppercase tracking-widest text-midnight-cherry">
                  On the floor right now
                </p>
              )}
              <Link
                to="/what-to-expect"
                className="site-header-line hidden sm:block text-xs font-body normal-case tracking-normal text-patina-mint hover:text-midnight-cherry transition-colors"
                title="What each level means & ordering tips"
              >
                What to expect?
              </Link>
            </div>
            {crew.length > 0 && (
              <p className="site-header-line text-sm font-semibold">{crew.join(' · ')}</p>
            )}
            <KitchenStatusDetails flush activeCount={activeCount} wait={wait} loading={loading} />
          </div>
        </div>
        {orderingEnabled ? (
          <Link
            to="/menu"
            aria-label={cta}
            title={cta}
            className="hidden flex-shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-full bg-midnight-cherry px-4 py-2 text-sm font-heading uppercase tracking-wide text-white chrome-hover md:inline-flex"
          >
            {cta}
            <ArrowRight size={13} aria-hidden="true" />
          </Link>
        ) : (
          <span className="ml-auto text-xs font-heading uppercase tracking-wide text-muted-foreground">Ordering paused</span>
        )}
      </div>
    </div>
  );
}