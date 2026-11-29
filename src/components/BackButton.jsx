import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronLeft } from 'lucide-react';

// Shared mobile back control: one tap goes back through history, and when the
// customer landed on this screen directly (deep link, notification, WebView
// relaunch) with no history behind them, it goes to `fallback` instead of
// leaving them stranded on the same page.
export default function BackButton({ fallback = '/', label = 'Back', className = '' }) {
  const navigate = useNavigate();

  const goBack = () => {
    if (window.history.length > 1) navigate(-1);
    else navigate(fallback);
  };

  return (
    <button
      type="button"
      onClick={goBack}
      className={`md:hidden fixed left-4 z-[55] tap-44 flex items-center gap-1.5 glass-back select-none ${className}`}
      style={{ bottom: 'calc(4.5rem + env(safe-area-inset-bottom))' }}
      aria-label="Go back"
    >
      <ChevronLeft size={18} className="text-midnight-cherry" />
      <span className="text-xs font-heading uppercase tracking-wide text-obsidian-roast">{label}</span>
    </button>
  );
}