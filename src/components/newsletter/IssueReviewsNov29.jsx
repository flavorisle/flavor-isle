import React from 'react';
import { Link } from 'react-router-dom';

// Saved copy of the issue sent to subscribers on November 29, 2026, kept so
// anyone who missed the email can read it here. Same words, same photos.

const SCORES = [
  { name: 'Google', score: '4.7', note: '445 reviews' },
  { name: 'Yelp', score: '4.9', note: '29 reviews' },
  { name: 'Tripadvisor', score: '4.5', note: '30 reviews' },
  { name: 'Facebook', score: '90%', note: '249 recommend' },
  { name: 'Trustpilot', score: '4.7', note: '34 reviews' },
];

const ORDERS = [
  {
    item: 'Bacon double, Cajun fries, peanut butter shake',
    photo: 'https://base44.app/api/apps/6a3d84f2fe4ae4efe7f629bf/files/mp/public/6a3d84f2fe4ae4efe7f629bf/a4b17ed7c_menu-item-7rj7gyarxj5xjce6uh6i6qeq-800x685.webp',
    alt: 'Bacon double cheeseburger',
    quote: 'Everything is made fresh as you order and it\u2019s well worth the wait.',
    who: 'Jeff S. \u00b7 Yelp',
  },
  {
    item: 'The chuck wagon',
    photo: 'https://base44.app/api/apps/6a3d84f2fe4ae4efe7f629bf/files/mp/public/6a3d84f2fe4ae4efe7f629bf/c092af2e3_menu-item-sab3ljnxbv4zr7b2hezfnaqn-800x800.webp',
    alt: 'Chuckwagon sandwich',
    quote: 'It was incredible, one of the best I\u2019ve had.',
    who: 'Sydney L. \u00b7 Yelp',
  },
  {
    item: 'Pork tenderloin',
    photo: 'https://base44.app/api/apps/6a3d84f2fe4ae4efe7f629bf/files/mp/public/6a3d84f2fe4ae4efe7f629bf/19f9ba495_menu-item-74griojmx77l6rj5w3ysi7pm-600x800.webp',
    alt: 'Pork tenderloin sandwich',
    quote: 'The pork tenderloin was perfectly crispy and seasoned well.',
    who: 'Holly W. \u00b7 Yelp',
  },
  {
    item: 'Mini burgers and fried mushrooms',
    photo: 'https://base44.app/api/apps/6a3d84f2fe4ae4efe7f629bf/files/mp/public/6a3d84f2fe4ae4efe7f629bf/e441aa23c_menu-item-wgmpcvo2kvnthu32wkmyhqv4-762x800.webp',
    alt: 'Mini burger',
    quote: 'Actually just try everything! The ice cream is fantastic.',
    who: 'Rebecca L. \u00b7 Yelp',
  },
  {
    item: 'Cheeseburger and curly fries',
    photo: 'https://base44.app/api/apps/6a3d84f2fe4ae4efe7f629bf/files/mp/public/6a3d84f2fe4ae4efe7f629bf/f7f79026e_menu-item-aojvtfwpkdb6ebvqfitqvp2r-800x600.webp',
    alt: 'Curly fries',
    quote: 'Fresh not frozen burger. And you can taste the difference!',
    who: 'Chris S. \u00b7 Yelp',
  },
  {
    item: 'Butterscotch shake at the picnic tables',
    photo: 'https://base44.app/api/apps/6a3d84f2fe4ae4efe7f629bf/files/mp/public/6a3d84f2fe4ae4efe7f629bf/080c07b1d_menu-item-oxdtpymose2fjfrmup57v47n-800x800.webp',
    alt: 'Butterscotch milkshake',
    quote: 'I\u2019ve been wanting a butterscotch milkshake and I finally got my craving filled.',
    who: 'Kelly F. \u00b7 Yelp',
  },
];

const INTERSTATE = [
  {
    quote: 'This place was super easy to get to from the interstate and way better tasting and maybe even more affordable than stopping at a fast food chain.',
    who: 'Sydney L. \u00b7 Yelp',
  },
  {
    quote: 'Get off the hwy, drive past the chains and you will find this gem.',
    who: 'Chris S. \u00b7 Yelp',
  },
  {
    quote: 'Saw the massive Buckees but decided to head into town and support a local business.',
    who: 'Thomas Llewellyn \u00b7 Google',
  },
  {
    quote: 'My favourite stop during our time in the US. Not just because the milkshakes and burgers were on another level, but because of the warm welcome and hospitality.',
    who: 'Toby Wadey \u00b7 Google',
  },
];

const WALL = [
  { quote: 'the BEST food and milkshakes in the area', who: 'Facebook reviewer' },
  { quote: 'Truly a hidden gem.', who: 'Juwan C. \u00b7 Yelp' },
  { quote: 'Worth the drive if you are around!', who: 'John W. \u00b7 Yelp' },
  { quote: 'I will be stopping here on every road trip.', who: 'Emily A. \u00b7 Yelp' },
];

export default function IssueReviewsNov29() {
  return (
    <article className="card-diner overflow-hidden">
      <img
        src="https://base44.app/api/apps/6a3d84f2fe4ae4efe7f629bf/files/mp/public/6a3d84f2fe4ae4efe7f629bf/dfe735e71_reviews-og.png"
        alt="What people are saying about Flavor Isle"
        className="w-full h-56 sm:h-72 object-cover"
      />
      <div className="p-6 sm:p-8">
        <p className="font-heading text-xs tracking-[0.18em] uppercase text-smashie-yellow">
          Isle News · November 29, 2026
        </p>
        <h2 className="font-heading text-3xl sm:text-4xl text-obsidian-roast mt-2 mb-3">
          787 reviews, and the same few words keep showing up.
        </h2>
        <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">
          Our reviews page pulls it all into one place at{' '}
          <Link to="/reviews" className="text-midnight-cherry font-semibold underline">flavor-isle.com/reviews</Link>{' '}
          — Google, Yelp, Tripadvisor, Facebook and Trustpilot, side by side with the videos food creators shot at our counter.
        </p>
        <p className="text-sm sm:text-base text-muted-foreground leading-relaxed mt-3">
          We read the whole thing end to end. The verdict is almost boring, in the best way: fresh food cooked when you order it,
          shakes worth the trip, and somebody at the counter who treats you like a neighbor. Here is the honest summary, mostly in
          their words instead of ours.
        </p>

        <h3 className="font-heading text-2xl text-obsidian-roast mt-8 mb-3">01 · The scoreboard</h3>
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          {SCORES.map((s) => (
            <div key={s.name} className="bg-vanilla-malt rounded-xl p-3 text-center">
              <p className="font-heading text-2xl text-midnight-cherry leading-none">{s.score}</p>
              <p className="font-heading text-[11px] tracking-[0.14em] uppercase text-obsidian-roast mt-1">{s.name}</p>
              <p className="text-[11px] text-muted-foreground mt-0.5">{s.note}</p>
            </div>
          ))}
        </div>
        <p className="text-sm text-muted-foreground leading-relaxed mt-4">
          That is 787 reviews and recommendations across five sites. The counts are the ones printed on our reviews page, not a
          live ticker.
        </p>

        <h3 className="font-heading text-2xl text-obsidian-roast mt-8 mb-2">02 · Six orders that keep coming up in the reviews</h3>
        <p className="text-sm text-muted-foreground leading-relaxed mb-4">
          We went looking for one thing: what people say they ate. These six showed up again and again. Next time you are staring
          at the board, start here.
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {ORDERS.map((o) => (
            <div key={o.item}>
              <img src={o.photo} alt={o.alt} className="w-full h-36 object-cover rounded-xl" />
              <p className="font-heading text-base text-obsidian-roast mt-2 leading-snug">{o.item}</p>
              <p className="text-xs italic text-muted-foreground leading-relaxed mt-1">“{o.quote}”</p>
              <p className="text-[11px] text-muted-foreground mt-1">{o.who}</p>
            </div>
          ))}
        </div>
        <p className="text-sm text-muted-foreground leading-relaxed mt-4">
          Also earning shout-outs: the chili dog (Emily A.), the onion rings and fried mushrooms (Rebecca L.), the mozzarella
          sticks (“some of the best in the game,” per TikTok’s ashtonsjokes), and the ice cream case, which Rebecca called
          fantastic. Every one of those is on the menu board today.
        </p>

        <img
          src="https://media.base44.com/images/public/6a3d84f2fe4ae4efe7f629bf/b2e82dac6_IMG_1268.jpeg"
          alt="Burger patties and buns cooking on the Flavor Isle flat-top grill"
          className="w-full h-56 sm:h-72 object-cover rounded-xl mt-6"
        />
        <p className="text-xs text-muted-foreground mt-2">
          Fresh off the flat-top. Every burger is hand-pattied and cooked when you order it.
        </p>

        <h3 className="font-heading text-2xl text-obsidian-roast mt-8 mb-2">03 · The interstate crowd</h3>
        <p className="text-sm text-muted-foreground leading-relaxed">
          Most of these reviews start the same way: somebody got off at Exit 38.
        </p>
        <p className="text-sm text-muted-foreground leading-relaxed mt-2 mb-4">
          Seven tenths of a mile off the interstate, past the chain signs, into Smiths Grove. That short drive shows up in review
          after review.
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {INTERSTATE.map((q) => (
            <div key={q.who} className="bg-vanilla-malt rounded-xl p-4">
              <p className="text-sm italic text-obsidian-roast leading-relaxed">“{q.quote}”</p>
              <p className="text-[11px] text-muted-foreground mt-2">{q.who}</p>
            </div>
          ))}
        </div>

        <h3 className="font-heading text-2xl text-obsidian-roast mt-8 mb-2">04 · The four lines we hear most.</h3>
        <p className="text-sm text-muted-foreground leading-relaxed mb-4">Short enough to print on the wall, and we probably will.</p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {WALL.map((w) => (
            <div key={w.who} className="bg-obsidian-roast text-white rounded-xl p-4">
              <p className="font-heading text-lg leading-snug">“{w.quote}”</p>
              <p className="text-[11px] text-white/70 mt-2">{w.who}</p>
            </div>
          ))}
        </div>

        <p className="font-heading text-[11px] tracking-[0.18em] uppercase text-midnight-cherry mt-8 mb-1">
          As seen on TikTok, Instagram &amp; Facebook
        </p>
        <h3 className="font-heading text-2xl text-obsidian-roast mb-2">05 · Luke Collins came back. Twice in one week.</h3>
        <p className="text-sm text-muted-foreground leading-relaxed">
          Luke (@lukefoods, 1.4M on TikTok) has now reviewed the Isle four times. His Saturday video, “This 1964 Institution STILL
          Serves Some Of The Best Burgers, Onion Rings And Hot Fudge Cake: Ever!” pulled 1.5K likes and 237 shares. His Facebook
          post the same week rated us 9/10 with 391 reactions, and his Instagram post, taking his uncle to the Isle for the first
          time, has 876 likes.
        </p>
        <p className="text-sm text-muted-foreground leading-relaxed mt-3">
          All three are embedded on the reviews page, along with Big Scott’s food review, ashtonsjokes on the mozzarella sticks,
          remi4alltheesnackgod, livingwithdes, and Brandon Jarrett’s reel of the hand-pattied burgers.
        </p>

        <h3 className="font-heading text-2xl text-obsidian-roast mt-8 mb-2">06 · Put your hometown on the map</h3>
        <p className="text-sm text-muted-foreground leading-relaxed">
          The reviews page also has a map of where our visitors come from. Add your city and it drops a pin next to everyone else
          who made the trip. Only your city center is ever shown, never an address.
        </p>

        <div className="flex flex-wrap gap-3 mt-6">
          <Link to="/reviews" className="btn-cherry chrome-hover inline-flex items-center gap-2 px-5 py-2.5 text-sm font-heading">
            Read all 787 reviews
          </Link>
          <a
            href="https://g.page/r/CV6yjuufbFatEBE/review"
            target="_blank"
            rel="noopener noreferrer"
            className="btn-mint chrome-hover inline-flex items-center gap-2 px-5 py-2.5 text-sm font-heading"
          >
            Leave a Google review →
          </a>
        </div>

        <p className="text-sm text-muted-foreground leading-relaxed mt-5">
          Thank you to every one of you who took the time to write something. It is the cheapest advertising we have and the only
          kind we trust.
        </p>

        <div className="bg-obsidian-roast text-white rounded-2xl p-5 mt-6">
          <p className="font-heading text-xs tracking-[0.18em] uppercase text-smashie-yellow">Hours</p>
          <p className="text-sm mt-2">Monday to Saturday&nbsp;&nbsp;10:30 AM – 7:00 PM</p>
          <p className="text-sm">Sunday&nbsp;&nbsp;11:00 AM – 7:00 PM</p>
          <p className="text-xs text-white/70 mt-2">
            103 N Main St, Smiths Grove, KY · seven tenths of a mile off I-65 Exit 38. Happy hour 2:00 to 6:00 PM, half off drinks.
          </p>
        </div>

        <p className="font-heading text-xl text-obsidian-roast mt-6">See ya at the isle</p>
        <p className="font-heading text-sm tracking-[0.18em] uppercase text-midnight-cherry">Flavor Isle</p>
      </div>
    </article>
  );
}