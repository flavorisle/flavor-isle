import React from 'react';
import ReviewCard from '@/components/reviews/ReviewCard';
import { DATE_NIGHT_REVIEWS } from '@/lib/dateNightReviews';

// Reviews that appear only here (issue #358). The data lives in
// src/lib/dateNightReviews.js so the wording and dates can be filled in once,
// without touching this markup.
//
// Only reviews with the guest's own words are shown. A name with no wording
// behind it is not a review, so it is left out entirely rather than replaced
// with a line about which dish they ate.
export default function DateNightReviews() {
  const withWords = DATE_NIGHT_REVIEWS.filter((review) => String(review.quote || '').trim());

  if (withWords.length === 0) return null;

  return (
    <section className="dn2-block">
      <h2 className="dn2-h">What folks say</h2>

      <div className="grid gap-4 sm:grid-cols-3">
        {withWords.map((review) => (
          <ReviewCard
            key={review.name}
            text={review.quote}
            name={review.name}
            source={review.source}
            url={review.url}
            date={review.date}
          />
        ))}
      </div>
    </section>
  );
}