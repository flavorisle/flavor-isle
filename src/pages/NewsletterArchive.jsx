import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Mail, ChevronDown, Newspaper } from 'lucide-react';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import CartDrawer from '@/components/CartDrawer';
import Seo from '@/components/Seo';
import { NEWSLETTER_ISSUES } from '@/lib/newsletterIssues';

const BUTTON = 'btn-cherry chrome-hover inline-flex items-center gap-2 px-5 py-2.5 text-sm font-heading';

const NOV_28_OPENING =
  'We only get one of these a year, so we are making it count. Come in today, order whatever sounds good, and hold on to your receipt. It is your ticket in the drawing for a $25 gift certificate to the Isle.';

// Small Business Saturday issue, November 28, 2026 — copy supplied verbatim.
// No image block: the November 28 email's own photo was not found in the app's
// public files, so nothing is substituted for it.
function IssueSmallBusinessNov28() {
  return (
    <article className="card-diner overflow-hidden">
      <div className="p-6 sm:p-8">
        <p className="font-heading text-xs tracking-[0.18em] uppercase text-smashie-yellow">
          Isle News · November 28, 2026
        </p>
        <h2 className="font-heading text-3xl sm:text-4xl text-obsidian-roast mt-2 mb-3">
          Today is Small Business Saturday, and your receipt is your ticket.
        </h2>
        <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">{NOV_28_OPENING}</p>
        <p className="text-sm sm:text-base text-muted-foreground leading-relaxed mt-3">
          Every receipt from today is a ticket in the drawing for a $25 gift certificate. Dine in, come
          through the walk-up window, or order online for pickup. All three count. One day only, today,
          Saturday, November 28.
        </p>
        <p className="text-sm sm:text-base text-muted-foreground leading-relaxed mt-3">
          Open until 7:00 PM. 103 N Main St, Smiths Grove, 0.7 mi off I-65 Exit 38.
        </p>
        <p className="text-sm sm:text-base text-muted-foreground leading-relaxed mt-3">
          Also new at the Isle: Date Night for Two. Two burgers, one basket of crinkle-cut fries, two
          hand-spun shakes. You pick yours, send the link to your date, they pick theirs, and one of you
          pays once. Then come eat.
        </p>
        <div className="flex flex-wrap gap-3 mt-5">
          <Link to="/order" className={BUTTON}>Order pickup online →</Link>
          <Link to="/date-night/for-two" className={BUTTON}>Build your Date Night for Two →</Link>
        </div>
      </div>
    </article>
  );
}

// Wesley approved 2026-12-01: the November 10, 2026 issue was never sent to
// subscribers, so it comes out of the archive; the November 28, 2026 Small
// Business Saturday issue goes in newest-first, right under November 29.
const ARCHIVE_ISSUES = (() => {
  const kept = NEWSLETTER_ISSUES.filter((issue) => issue.slug !== 'product-update-november-10-2026');
  const nov28 = {
    slug: 'small-business-saturday-november-28-2026',
    date: 'November 28, 2026',
    title: 'Today is Small Business Saturday, and your receipt is your ticket.',
    summary: NOV_28_OPENING,
    Component: IssueSmallBusinessNov28,
  };
  const nov29 = kept.findIndex((issue) => issue.slug === 'reviews-november-29-2026');
  const list = [...kept];
  list.splice(nov29 >= 0 ? nov29 + 1 : 0, 0, nov28);
  return list;
})();

// Every past Isle News issue, newest first. The newest opens by default; tapping
// a card's header expands that issue inline so customers can read it here.
export default function NewsletterArchive() {
  const [openSlug, setOpenSlug] = useState(ARCHIVE_ISSUES[0]?.slug || null);

  return (
    <div className="min-h-screen bg-vanilla-malt">
      <Seo
        path="/newsletter-archive"
        title="Newsletter Archive | Past Issues — Flavor Isle"
        description="Read past Flavor Isle newsletters — community news, new menu items, seasonal shakes, and what's happening at the Isle in Smiths Grove, KY."
      />
      <Navbar />
      <CartDrawer />

      <section className="bg-patina-mint text-white px-4 sm:px-6 py-14">
        <div className="max-w-2xl mx-auto text-center">
          <div className="inline-flex items-center gap-2 bg-smashie-yellow text-obsidian-roast px-4 py-1.5 rounded-full font-heading text-sm tracking-wide mb-5">
            <Newspaper size={16} /> ISLE NEWS
          </div>
          <h1 className="font-heading text-4xl sm:text-5xl leading-tight">Newsletter Archive</h1>
          <p className="font-body text-lg text-white/90 mt-4">
            Missed an issue? Everything we've sent is here — newest first.
          </p>
          <Link
            to="/newsletter"
            className="btn-yellow chrome-hover inline-flex items-center gap-2 mt-6 px-6 py-3 text-sm font-heading"
          >
            <Mail size={16} /> Get the next one
          </Link>
        </div>
      </section>

      <section className="max-w-2xl mx-auto px-4 sm:px-6 py-10 space-y-6">
        {ARCHIVE_ISSUES.length === 0 ? (
          <div className="card-diner p-10 text-center">
            <p className="font-heading text-xl text-obsidian-roast">No issues archived yet</p>
            <p className="text-sm text-muted-foreground mt-1">Past newsletters will appear here.</p>
          </div>
        ) : (
          ARCHIVE_ISSUES.map((issue) => {
            const open = openSlug === issue.slug;
            const Issue = issue.Component;
            return (
              <div key={issue.slug} id={issue.slug} className="card-diner overflow-hidden">
                <button
                  type="button"
                  onClick={() => setOpenSlug(open ? null : issue.slug)}
                  aria-expanded={open}
                  className="w-full flex items-center gap-4 p-4 text-left"
                >
                  {issue.image && (
                    <img
                      src={issue.image}
                      alt={issue.imageAlt}
                      width="200"
                      height="200"
                      loading="lazy"
                      decoding="async"
                      className="w-16 h-16 sm:w-20 sm:h-20 rounded-xl object-cover flex-shrink-0"
                    />
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="font-heading text-xs tracking-[0.18em] uppercase text-smashie-yellow">
                      {issue.date}
                    </p>
                    <h2 className="font-heading text-xl sm:text-2xl text-obsidian-roast leading-tight mt-0.5">
                      {issue.title}
                    </h2>
                    <p className="text-sm text-muted-foreground leading-snug mt-1 line-clamp-2">
                      {issue.summary}
                    </p>
                  </div>
                  <ChevronDown
                    size={20}
                    className={`flex-shrink-0 text-midnight-cherry transition-transform ${open ? 'rotate-180' : ''}`}
                  />
                </button>

                {open && (
                  <div className="border-t border-border bg-white">
                    <Issue />
                  </div>
                )}
              </div>
            );
          })
        )}
      </section>

      <Footer />
    </div>
  );
}