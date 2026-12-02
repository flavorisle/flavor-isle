import React from 'react';

// Hours, location and wait-time answers, rendered as visible text rather than
// inside a collapsed accordion so assistants and crawlers read them without
// clicking. The same facts feed the FAQ page's FAQPage structured data.
export default function VisitFacts({ facts = [] }) {
  if (facts.length === 0) return null;

  return (
    <section className="max-w-3xl mx-auto px-4 sm:px-6 pt-10">
      <div className="card-diner p-5 sm:p-7">
        <h2 className="font-heading text-2xl text-midnight-cherry mb-1">
          Hours, getting here and wait times
        </h2>
        <p className="text-sm text-muted-foreground mb-4">
          The three things people ask before they pull up.
        </p>
        <div className="divide-y divide-border">
          {facts.map((f) => (
            <div key={f.q} className="py-4 first:pt-0 last:pb-0">
              <h3 className="font-heading text-lg sm:text-xl text-obsidian-roast leading-tight">{f.q}</h3>
              <p className="text-sm text-muted-foreground leading-relaxed mt-2">{f.a}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}