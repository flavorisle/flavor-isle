// The one review card. Every place a review is shown as a card — the home
// page, the Reviews page's wall and carousel, Date Night for Two — renders
// this component, so the design and layout are identical everywhere. The only
// thing that changes from card to card is the platform the review came from
// and the link that opens it there.
import React from 'react';
import { Star, ExternalLink } from 'lucide-react';
import { reviewSource } from '@/lib/reviewSources';

export default function ReviewCard({ text, name, source, rating, url, date, className = '' }) {
  // A review is only ever the words the guest actually wrote. One with no
  // wording is not shown at all — no stand-in, no summary of what they ate.
  if (!String(text || '').trim()) return null;

  const platform = reviewSource(source);
  const label = platform ? platform.label : 'Flavor Isle';
  const href = url || (platform ? platform.url : '');
  const stars = Math.max(0, Math.min(5, Math.round(rating || (platform ? 5 : 0))));

  return (
    <article className={`card-diner p-5 h-full flex flex-col ${className}`}>
      <div className="flex items-center justify-between gap-3 mb-3">
        <span className="inline-flex items-center gap-2 min-w-0">
          <span
            className={`inline-flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-full text-[11px] font-heading ${
              platform ? platform.badgeClass : 'bg-patina-mint text-white'
            }`}
            aria-hidden="true"
          >
            {platform ? platform.badge : 'FI'}
          </span>
          <span className="truncate text-xs font-heading uppercase tracking-wider text-obsidian-roast">
            {label}
          </span>
        </span>
        {href && (
          <a
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex flex-shrink-0 items-center gap-1 text-xs font-heading uppercase tracking-wider text-patina-mint hover:text-midnight-cherry transition-colors"
          >
            Read on {label} <ExternalLink size={11} aria-hidden="true" />
          </a>
        )}
      </div>

      <div className="flex gap-0.5 mb-3" role="img" aria-label={`Rated ${stars} out of 5`}>
        {[...Array(5)].map((_, i) => (
          <Star
            key={i}
            size={14}
            className={i < stars ? 'text-smashie-yellow fill-smashie-yellow' : 'text-gray-200'}
            aria-hidden="true"
          />
        ))}
      </div>

      <blockquote className="text-[15px] leading-relaxed text-muted-foreground flex-1">
        {`“${text}”`}
      </blockquote>

      <p className="mt-3 font-heading text-sm text-obsidian-roast">
        — {name}{date ? ` · ${date}` : ''}
      </p>
    </article>
  );
}