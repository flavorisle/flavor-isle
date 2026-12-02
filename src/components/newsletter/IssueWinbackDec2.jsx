import React from 'react';
import { Link } from 'react-router-dom';

// Issue #396 — the three approved win-back emails, saved so anyone can read
// them here. Same words and same menu photos as the emails that went out, with
// one deliberate omission: the codes themselves. /newsletter-archive is public,
// so printing WEMISSYOU30/60/180 would hand every code to anyone. The offer is
// here; the code only ever arrives by email.
const PHOTOS = {
  cheeseburger: 'https://items-images-production.s3.us-west-2.amazonaws.com/files/b764a01145ba3e556049e4a6cd5e39b5333c599a/original.jpeg',
  baconCheeseburger: 'https://items-images-production.s3.us-west-2.amazonaws.com/files/ad8d76bbb47a33f888d3be71567d319d94c65082/original.jpeg',
  curlyFries: 'https://items-images-production.s3.us-west-2.amazonaws.com/files/38a611076ccd03a8d951041f9f5419d835410fe0/original.jpeg',
  chocolateShake: 'https://items-images-production.s3.us-west-2.amazonaws.com/files/c59e1956e7aafd8972d0793828ed15ade1d4f3fa/original.jpeg',
  doubleCheeseburger: 'https://items-images-production.s3.us-west-2.amazonaws.com/files/1b6e0909b1fdbe33d4e2df41b1e87aee97b3f99a/original.jpeg',
};

const EYEBROW = 'font-heading text-xs tracking-[0.18em] uppercase text-smashie-yellow';
const HEADLINE = 'font-heading text-2xl sm:text-3xl text-obsidian-roast mt-1 mb-2';
const COPY = 'text-sm sm:text-base text-muted-foreground leading-relaxed';
const TERMS = '$10 minimum · one use per customer · good for 21 days · Online orders at flavor-isle.com';

// One email in the series: its eyebrow, headline, words, photos and offer.
function WinbackEmail({ eyebrow, headline, children, photos, offer, percent }) {
  return (
    <section className="border-t border-border pt-6 mt-6 first:border-0 first:pt-0 first:mt-0">
      <p className={EYEBROW}>{eyebrow}</p>
      <h3 className={HEADLINE}>{headline}</h3>
      <div className="space-y-3">{children}</div>

      {photos.length === 1 ? (
        <img
          src={photos[0].src}
          alt={photos[0].alt}
          width="500"
          height="300"
          loading="lazy"
          decoding="async"
          className="w-full rounded-2xl object-cover mt-4 aspect-[5/3] bg-muted"
        />
      ) : (
        <div className="grid grid-cols-3 gap-2 mt-4">
          {photos.map((photo) => (
            <img
              key={photo.src}
              src={photo.src}
              alt={photo.alt}
              width="200"
              height="200"
              loading="lazy"
              decoding="async"
              className="w-full rounded-xl object-cover aspect-square bg-muted"
            />
          ))}
        </div>
      )}

      <div className="mt-4 rounded-2xl border-2 border-dashed border-midnight-cherry bg-[#FFF8E7] px-5 py-4 text-center">
        <p className="font-heading text-sm tracking-[0.14em] uppercase text-midnight-cherry">The offer</p>
        <p className="font-heading text-2xl text-obsidian-roast mt-1">{percent}% off your order</p>
        <p className="text-sm text-muted-foreground mt-1 leading-relaxed">{offer}</p>
        <p className="text-xs text-muted-foreground mt-2 leading-relaxed">{TERMS}</p>
      </div>
    </section>
  );
}

export default function IssueWinbackDec2() {
  return (
    <article className="card-diner overflow-hidden">
      <div className="p-6 sm:p-8">
        <p className={EYEBROW}>Isle News · December 2, 2026</p>
        <h2 className="font-heading text-3xl sm:text-4xl text-obsidian-roast mt-2 mb-3">
          We miss you, and here is 10% to prove it.
        </h2>
        <p className={COPY}>
          Three emails went out today to folks we have not seen in a while, one for each stretch of time away.
          If one of them was yours, the code is in that email. If you never got one, this is what you missed.
        </p>

        <WinbackEmail
          eyebrow="We miss you"
          headline="It has been about a month."
          photos={[{ src: PHOTOS.cheeseburger, alt: 'Flavor Isle cheeseburger' }]}
          percent={10}
          offer="Here is 10% off your next online order. Put the code from your email in when you check out."
        >
          <p className={COPY}>
            The grill is still going, the fries still come out hot, and the shakes are still spun by hand. We
            would like to see you back at the counter.
          </p>
        </WinbackEmail>

        <WinbackEmail
          eyebrow="It has been a while"
          headline="Your seat is still here."
          photos={[
            { src: PHOTOS.baconCheeseburger, alt: 'Bacon cheeseburger' },
            { src: PHOTOS.curlyFries, alt: 'Curly fries' },
            { src: PHOTOS.chocolateShake, alt: 'Chocolate milkshake' },
          ]}
          percent={15}
          offer="Here is 15% off your next online order to make the trip easy. The code is in your email."
        >
          <p className={COPY}>
            It has been a few months since your last order, and that is too long. Same burgers, same hand-spun
            shakes, same folks behind the counter.
          </p>
        </WinbackEmail>

        <WinbackEmail
          eyebrow="Come back and see us"
          headline="It has been too long."
          photos={[{ src: PHOTOS.doubleCheeseburger, alt: 'Flavor Isle double cheeseburger' }]}
          percent={20}
          offer="Take 20% off your next online order. That is the biggest one we send. The code is in your email."
        >
          <p className={COPY}>
            Long enough that we wanted to make it worth your drive. We are still right here on Main Street in
            Smiths Grove, still cooking everything to order, and still open until 7 every night.
          </p>
        </WinbackEmail>

        <div className="border-t border-border mt-6 pt-5">
          <p className={COPY}>
            Open every day until 7. 103 N Main St in Smiths Grove, 0.7 miles off I-65 Exit 38.
          </p>
          <p className={`${COPY} mt-3`}>Come hungry,</p>
          <p className={COPY}>Smashie and the Flavor Isle crew</p>
          <div className="flex flex-wrap gap-3 mt-5">
            <Link to="/menu" className="btn-cherry chrome-hover inline-flex items-center gap-2 px-5 py-2.5 text-sm font-heading">
              See the menu →
            </Link>
            <Link to="/rewards" className="btn-mint chrome-hover inline-flex items-center gap-2 px-5 py-2.5 text-sm font-heading">
              Star Rewards →
            </Link>
          </div>
        </div>
      </div>
    </article>
  );
}