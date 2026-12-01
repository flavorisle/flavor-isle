import React from 'react';
import { Flame } from 'lucide-react';

export default function KitchenStatusDetails({ activeCount, wait, loading, cells = false }) {
  const orders = Math.max(0, Number(activeCount) || 0);
  // Only the live estimate is shown — never a stage range — so the bar carries
  // one wait number that matches the order button.
  const waitLabel = wait || '';

  const flame = <Flame size={14} className="flex-shrink-0 text-smashie-yellow" aria-hidden="true" />;
  const detail = loading ? <span>Checking the grill…</span> : (
    <>
      <span>{orders === 0 ? 'Kitchen is clear' : `${orders} order${orders === 1 ? '' : 's'} in progress`}</span>
      {waitLabel && (
        <>
          <span aria-hidden="true">·</span>
          <span>wait {waitLabel}</span>
        </>
      )}
    </>
  );

  // cells: hand the flame and the text back as two grid cells, so a parent grid
  // can put the flame in the logo's column and start the text flush under the
  // wordmark.
  if (cells) {
    return (
      <>
        <span className="flex justify-center">{flame}</span>
        <p className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs sm:text-sm leading-none text-muted-foreground">{detail}</p>
      </>
    );
  }

  return (
    <p className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs sm:text-sm text-muted-foreground">
      {flame}
      {detail}
    </p>
  );
}