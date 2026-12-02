// The three crew titles, explained. Small, quiet, and reusable — the crew
// names shown elsewhere carry the titles, and this is where a guest learns
// what each one actually means.

const TITLES = [
  {
    title: 'Flavorista™',
    line: 'The all-round expert, the way a barista is the coffee expert — grill and shake machine both.',
  },
  {
    title: 'Burgerista™',
    line: 'The burger expert: fresh patties, the build, and the deluxe call.',
  },
  {
    title: 'Shakerista™',
    line: 'The shake and mixology expert: flavors, thickness, and every malt on the board.',
  },
];

export default function CrewGlossary({ className = '' }) {
  return (
    <section className={`bg-white/70 border border-midnight-cherry/15 rounded-xl px-5 py-4 ${className}`}>
      <h2 className="font-heading uppercase tracking-widest text-midnight-cherry text-sm m-0 mb-2">
        What the crew titles mean
      </h2>
      <dl className="grid gap-2 sm:grid-cols-3 m-0">
        {TITLES.map((t) => (
          <div key={t.title}>
            <dt className="font-heading text-obsidian-roast text-base leading-tight">{t.title}</dt>
            <dd className="text-[13px] leading-snug text-muted-foreground m-0">{t.line}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}