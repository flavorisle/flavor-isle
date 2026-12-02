import { useEffect, useState } from 'react';
import { fetchCrew } from '@/lib/crewCache';
import { crewTitle } from '@/lib/crewTitles';

// The crew clocked in at this moment, straight from the Square clock by way of
// the Pulse staff app. First names only, and only while the doors are open:
// when nobody is on the clock the page says so instead of guessing.

const CARD = 'rounded-2xl border border-midnight-cherry/15 bg-white px-6 py-8 text-center';

export default function WhoIsOnNow({ open }) {
  const [state, setState] = useState({ loading: true, crew: [] });

  useEffect(() => {
    if (!open) return undefined;
    let active = true;
    const load = async () => {
      const next = await fetchCrew();
      if (active) setState({ loading: false, crew: next.fresh ? next.crew : [] });
    };
    load();
    const id = setInterval(load, 120000);
    return () => {
      active = false;
      clearInterval(id);
    };
  }, [open]);

  if (!open) {
    return (
      <div className={CARD}>
        <p className="font-heading text-xl text-obsidian-roast m-0">The doors are closed right now</p>
        <p className="text-sm text-muted-foreground mt-2 mb-0">This page fills in as soon as the crew clocks in for the day.</p>
      </div>
    );
  }

  if (state.loading) {
    return (
      <div className={CARD}>
        <p className="text-sm text-muted-foreground m-0">Checking the clock…</p>
      </div>
    );
  }

  if (state.crew.length === 0) {
    return (
      <div className={CARD}>
        <p className="font-heading text-xl text-obsidian-roast m-0">Somebody is back there cooking</p>
        <p className="text-sm text-muted-foreground mt-2 mb-0">We could not reach the clock just now. Say hey when you walk in.</p>
      </div>
    );
  }

  return (
    <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 list-none p-0 m-0">
      {state.crew.map((person, i) => (
        <li
          key={`${person.first_name}-${i}`}
          className="flex items-center gap-3 rounded-2xl border border-midnight-cherry/15 bg-white px-4 py-3"
        >
          <span className="w-11 h-11 rounded-full bg-midnight-cherry text-white font-heading text-lg flex items-center justify-center flex-shrink-0">
            {person.first_name.charAt(0)}
          </span>
          <div className="min-w-0">
            <p className="font-heading text-lg text-obsidian-roast m-0 leading-tight truncate">{person.first_name}</p>
            {crewTitle(person.first_name) && (
              <p className="text-[11px] font-heading uppercase tracking-widest text-midnight-cherry m-0">
                {crewTitle(person.first_name)}
              </p>
            )}
          </div>
        </li>
      ))}
    </ul>
  );
}