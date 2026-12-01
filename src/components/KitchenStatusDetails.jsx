import React from 'react';
import { Flame } from 'lucide-react';

export default function KitchenStatusDetails({ activeCount, wait, loading, flush = false }) {
  const orders = Math.max(0, Number(activeCount) || 0);
  // Only the live estimate is shown — never a stage range — so the bar carries
  // one wait number that matches the order button.
  const waitLabel = wait || '';

  // A quiet kitchen shows no order line at all: the header keeps just the
  // busyness level instead of a "Kitchen is clear" row.
  if (!loading && orders === 0) return null;

  const flame = <Flame size={14} className="flex-shrink-0 text-smashie-yellow" aria-hidden="true" />;
  const detail = loading ? <span>Checking the grill…</span> : (
    <>
      <span>{`${orders} order${orders === 1 ? '' : 's'} on the grill`}</span>
      {waitLabel && (
        <>
          <span className={flush ? 'mx-2' : undefined} aria-hidden="true">·</span>
          <span>wait {waitLabel}</span>
        </>
      )}
    </>
  );

  // The icon does not take up text space in the shared wordmark column.
  if (flush) {
    return (
      <div className="flex items-center gap-2 text-xs sm:text-sm text-muted-foreground">
        <span className="-ml-14 flex h-0 w-12 flex-shrink-0 items-center justify-center">{flame}</span>
        <p className="site-header-line min-w-0">{detail}</p>
      </div>
    );
  }

  return (
    <p className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs sm:text-sm text-muted-foreground">
      {flame}
      {detail}
    </p>
  );
}