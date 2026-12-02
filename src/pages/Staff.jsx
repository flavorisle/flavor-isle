import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import CartDrawer from '@/components/CartDrawer';
import Seo from '@/components/Seo';
import CrewGlossary from '@/components/CrewGlossary';
import WhoIsOnNow from '@/components/staff/WhoIsOnNow';
import useLiveStatus from '@/hooks/useLiveStatus';

// Who's Working — the live roster behind the counter, plus what the crew titles
// actually mean. The roster comes from the same clock as the header band, so
// it is the crew really on the floor, not a list somebody has to keep updated.
export default function Staff() {
  const { isClosed } = useLiveStatus();

  return (
    <div className="min-h-screen bg-vanilla-malt">
      <Seo
        title="Who's Working — Meet the Flavor Isle Crew | Smiths Grove KY"
        description="See who is on the floor right now at Flavor Isle in Smiths Grove, Kentucky, and what our crew titles mean. First names only, straight from the clock."
      />
      <Navbar />

      <main className="max-w-4xl mx-auto w-full px-4 sm:px-6 py-10 sm:py-14">
        <header className="text-center mb-8">
          <p className="font-heading text-midnight-cherry text-sm tracking-[0.3em] mb-2">BEHIND THE COUNTER</p>
          <h1 className="font-heading text-4xl sm:text-5xl text-obsidian-roast leading-tight">Who's Working</h1>
          <p className="text-muted-foreground mt-3 text-base max-w-xl mx-auto">
            The folks pressing patties, spinning shakes, and hollering your name when it hits the counter. Here is who is on the floor right now.
          </p>
        </header>

        <section aria-labelledby="on-the-floor">
          <div className="flex items-baseline justify-between gap-3 mb-3">
            <h2 id="on-the-floor" className="font-heading text-xl text-obsidian-roast m-0">On the floor right now</h2>
            <span className="font-heading text-[11px] uppercase tracking-widest text-midnight-cherry">Live from the clock</span>
          </div>
          <WhoIsOnNow open={!isClosed} />
          <p className="text-xs text-muted-foreground mt-3 mb-0">
            First names only. If the crew just clocked in, give this page a minute to catch up.
          </p>
        </section>

        <section className="mt-10" aria-labelledby="the-team">
          <h2 id="the-team" className="font-heading text-2xl text-obsidian-roast">The team behind the counter</h2>
          <p className="text-[15px] leading-relaxed text-obsidian-roast/90 mt-2">
            Flavor Isle has been the same family-run stand on Main Street in Smiths Grove since 1964. Same griddle going, same small dining room, same big burger energy. The faces change over the years. The way we cook does not: fresh, never frozen, made to order, handed over by somebody who is glad you drove out.
          </p>
          <p className="text-[15px] leading-relaxed text-obsidian-roast/90 mt-3">
            Our crew titles are earned, not assigned. They tell you who to ask when you want the inside line on a burger, a shake, or the whole menu.
          </p>
          <CrewGlossary className="mt-5" />
        </section>

        <section className="mt-10 text-center">
          <h2 className="font-heading text-2xl text-obsidian-roast">Come say hey in person</h2>
          <p className="text-sm text-muted-foreground mt-2 mb-5">
            Order ahead and we will have it waiting. Or pull up a seat and watch the whole thing happen.
          </p>
          <Link to="/menu" className="btn-cherry chrome-hover inline-flex items-center gap-2 px-7 py-3.5 text-sm">
            Order Now <ArrowRight size={16} />
          </Link>
        </section>
      </main>

      <Footer />
      <CartDrawer />
    </div>
  );
}