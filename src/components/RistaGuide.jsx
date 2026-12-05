// What the crew titles mean, on the What to Expect page (issue #398).
//
// The first three lines are the site's own copy from CrewGlossary.jsx, word for
// word, so the two places a guest can read them never drift apart. Sproutista is
// written from its own emblem artwork (the burgers side and the shakes side, both
// still in training) and is flagged for Wesley's word.

const RISTAS = [
  {
    title: 'Burgerista™',
    line: 'The burger expert: fresh patties, the build, and the deluxe call.',
  },
  {
    title: 'Shakerista™',
    line: 'The shake and mixology expert: flavors, thickness, and every malt on the board.',
  },
  {
    title: 'Flavorista™',
    line: 'The all-round expert, the way a barista is the coffee expert — grill and shake machine both.',
  },
  {
    title: 'Sproutista™',
    line: 'The one in training: learning the burgers and the shakes both, working toward the gourmet flavor.',
  },
];

export default function RistaGuide({ className = '' }) {
  return (
    <section className={`mb-10 ${className}`}>
      <h2 className="font-heading text-xl text-obsidian-roast mb-1.5">What the ristas are</h2>
      <p className="text-sm text-muted-foreground mb-4">
        Every title on the crew list is earned on the floor. Here is what each one means.
      </p>
      <dl className="grid gap-3 sm:grid-cols-2 m-0">
        {RISTAS.map((t) => (
          <div key={t.title} className="card-diner p-4">
            <dt className="font-heading text-midnight-cherry text-base leading-tight m-0">{t.title}</dt>
            <dd className="text-[13px] leading-snug text-muted-foreground m-0 mt-1">{t.line}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
