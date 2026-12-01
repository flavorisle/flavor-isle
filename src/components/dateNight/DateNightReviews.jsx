import React from 'react';
import ReviewCard from '@/components/reviews/ReviewCard';
import { DATE_NIGHT_REVIEWS } from '@/lib/dateNightReviews';

// Reviews that appear only here (issue #358). The data lives in
// src/lib/dateNightReviews.js so the wording and dates can be filled in once,
// without touching this markup. The card itself is the site's one review card.
export default function DateNightReviews() {
  return (
    <section className="dn2-block">
      <h2 className="dn2-h">What folks say</h2>

      <div className="grid gap-4 sm:grid-cols-3">
        {DATE_NIGHT_REVIEWS.map((review) => (
          <ReviewCard
            key={review.name}
            text={review.quote || (review.highlight ? `Wrote about the ${review.highlight}.` : '')}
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