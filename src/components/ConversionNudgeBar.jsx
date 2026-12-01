import React, { useEffect, useRef, useState } from 'react';
import useLiveStatus from '@/hooks/useLiveStatus';

export default function ConversionNudgeBar() {
  const [index, setIndex] = useState(0);
  const timerRef = useRef(null);
  // Orders on the grill and the wait both come from the busyness reading, so
  // this strip can never disagree with the status bar above it.
  const { wait, activeCount, deliveryEnabled } = useLiveStatus();
  const activeOrders = activeCount || 0;
  // Only the live estimate — with none sent, the wait line is left out entirely.
  const waitText = wait || '';

  const messages = [
    activeOrders > 0
      ? `🔥 ${activeOrders} order${activeOrders !== 1 ? 's' : ''} on the grill right now`
      : null,
    '⭐ 2nd online order scores 50 bonus Stars → free food awaits',
    waitText
      ? (deliveryEnabled
        ? `🚚 Pickup ready in ${waitText} · Delivery in ${waitText}`
        : `🚚 Pickup ready in ${waitText}`)
      : null,
    '❤️ Family-owned in Smiths Grove since 1964',
  ].filter(Boolean);

  useEffect(() => {
    if (timerRef.current) clearInterval(timerRef.current);
    if (messages.length <= 1) return undefined;
    timerRef.current = setInterval(() => {
      setIndex((i) => (i + 1) % messages.length);
    }, 4200);
    return () => clearInterval(timerRef.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [messages.length, activeOrders]);

  const msg = messages[index] || messages[0];

  return (
    <div className="bg-obsidian-roast text-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-2.5 flex items-center justify-center text-center">
        <span key={msg} className="text-xs sm:text-sm font-body tracking-wide truncate animate-float-up">
          {msg}
        </span>
      </div>
    </div>
  );
}