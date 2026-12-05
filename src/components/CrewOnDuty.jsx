import { useEffect, useState } from 'react';
import { fetchCrew } from '@/lib/crewCache';
import { crewTitle } from '@/lib/crewTitles';

// "Who's working right now" for the What to Expect page (issue #398).
//
// Same feed the top crew band uses — Square's clock by way of the Pulse staff
// app (getCrewOnDuty via fetchCrew). First name, Isle title and the clock role
// per person. Nothing stale is ever shown: a feed older than 10 minutes, or one
// that will not answer, reads as a loading line instead of yesterday's names.
export default function CrewOnDuty({ open }) {
  const [state, setState] = useState({ crew: [], asOf: 0, fresh: false, checked: false });

  useEffect(() => {
    if (!open) {
      setState({ crew: [], asOf: 0, fresh: false, checked: false });
      return undefined;
    }
    let active = true;
    const load = async () => {
      const next = await fetchCrew();
      if (active) setState({ ...next, checked: true });
    };
    load();
    const id = setInterval(load, 120000);
    return () => {
      active = false;
      clearInterval(id);
    };
  }, [open]);

  const crew = state.fresh ? state.crew : [];

  return (
    <section className="mb-10">
      <h2 className="font-heading text-xl text-obsidian-roast mb-1.5">Who&rsquo;s working right now</h2>
      <p className="text-sm text-muted-foreground mb-4">
        Straight off the clock in the kitchen. If your name is on this list, say hey when you walk in.
      </p>

      {!open ? (
        <div className="card-diner p-5">
          <p className="font-heading text-obsidian-roast text-base m-0">We&rsquo;re closed right now.</p>
          <p className="text-sm text-muted-foreground mt-1 mb-0">
            Open 10:30 AM Monday through Saturday, 11 AM Sunday. This list fills in once the crew clocks in.
          </p>
        </div>
      ) : crew.length > 0 ? (
        <ul className="list-none p-0 m-0 grid gap-2 sm:grid-cols-2">
          {crew.map((person, i) => {
            const title = crewTitle(person.first_name);
            return (
              <li
                key={`${person.first_name}-${i}`}
                className="card-diner p-4 flex items-center gap-3"
              >
                <span className="w-9 h-9 shrink-0 rounded-full bg-midnight-cherry/10 text-midnight-cherry font-heading text-base flex items-center justify-center">
                  {person.first_name.charAt(0)}
                </span>
                <span className="min-w-0">
                  <span className="block font-heading text-obsidian-roast text-base leading-tight">
                    {person.first_name}
                    {title ? <span className="text-midnight-cherry"> {title}</span> : null}
                  </span>
                  {person.role ? (
                    <span className="block text-[13px] text-muted-foreground leading-snug">{person.role}</span>
                  ) : null}
                </span>
              </li>
            );
          })}
        </ul>
      ) : (
        <div className="card-diner p-5">
          <p className="text-sm text-muted-foreground m-0">
            {state.checked
              ? 'The crew list isn\u2019t coming through this minute. Give us a call at (270) 563-4618 and we\u2019ll tell you who\u2019s on.'
              : 'Checking who\u2019s on the floor\u2026'}
          </p>
        </div>
      )}
    </section>
  );
}
