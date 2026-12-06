import React from 'react';
import { Quote } from 'lucide-react';

// One real Google review, used only on /menu. No star row: the star rating
// shown on Google is not verified for us, so it is deliberately left off.
const REVIEW_TEXT = "Best cheeseburger on the planet hands down. What an awesome little place. Friendly staff, neat little spot with the best cheeseburger I've ever had in my life!!";

export default function MenuReviewSpotlight() {
  return (
    <div className="px-4 sm:px-6 py-8">
      <div
        className="card-diner max-w-3xl mx-auto p-6 sm:p-8"
        style={{ borderLeft: '4px solid var(--midnight-cherry)' }}
      >
        <div className="flex items-center gap-2 mb-4">
          <span
            aria-hidden="true"
            className="w-7 h-7 rounded-full bg-white border border-border flex items-center justify-center flex-shrink-0"
          >
            <span className="font-heading text-[15px] leading-none text-patina-mint">G</span>
          </span>
          <span className="font-heading uppercase tracking-widest text-xs text-patina-mint">Google review</span>
          <Quote size={16} className="ml-auto text-midnight-cherry flex-shrink-0" aria-hidden="true" />
        </div>
        <blockquote className="text-lg sm:text-xl leading-relaxed text-obsidian-roast">
          {REVIEW_TEXT}
        </blockquote>
        <p className="mt-4 text-sm font-semibold text-muted-foreground">— Chad Cuba</p>
      </div>
    </div>
  );
}