// Issue #396 — the approved win-back emails, sent one lapse segment at a time.
//
// This is not a campaign: the caller names the segment and the exact recipients,
// and every address must already be a customer in the directory whose last order
// falls in that segment. That guard is the only thing standing between an
// arbitrary address and a marketing email, so it is never skipped.
//
// The copy below is the HTML Wesley approved on Dec 2, 2026 (docs/emails/
// winback-dec2), byte for byte. Only two things change per recipient: {first}
// becomes their first name, and PERSONAL_LINK becomes their unsubscribe token.
//
// The older 30-day job (sendWinbackEmail) keeps its own switch,
// winback_send_approved, and its own dessert copy. This function never reads it.

import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { Resend } from 'npm:resend@3.2.0';
import { brandedEmailHtml } from '../../shared/sendOrderEmails.ts';
import { loadBlockFilter } from '../../shared/blockedContacts.ts';
import { canSendMarketingEmail } from '../../shared/messagePolicy.ts';
import { normalizeEmail, isEmailableCustomer } from '../../shared/emailSafety.ts';
import { armWinbackCodeForSegment, winbackSegmentFor } from '../../shared/promoCode.ts';
import { loadWinbackCustomers, loadSubscriberConsent } from '../../shared/winbackAudience.ts';
import { getSmashieSettings } from '../../shared/smashieSettings.ts';
import { readAllRecords } from '../../shared/readAll.ts';

const FROM = 'Flavor Isle <smashie@flavor-isle.com>';
const SEGMENTS = ['d30', 'd60', 'd180'];

// The percent each approved email prints. The PromoCode record must carry
// exactly this number, or nothing is sent for the segment.
const EXPECTED_PERCENT = { d30: 10, d60: 15, d180: 20 };

const SUBJECTS = {
  d30: (firstName) => `It's been a month, ${firstName} - here's 10% off`,
  d60: (firstName) => `We saved your seat, ${firstName} - 15% off`,
  d180: (firstName) => `It has been too long, ${firstName} - 20% off to come back`,
};

// ── Approved bodies (docs/emails/winback-dec2), verbatim ──
const BODY_D30 = `
      <p style="color:#C0392B;font-family:'Oswald',Arial,sans-serif;font-size:13px;margin:0 0 6px;letter-spacing:3px;">WE MISS YOU</p>
      <p style="color:#141414;font-family:'Oswald',Arial,sans-serif;font-size:24px;margin:0 0 14px;letter-spacing:1px;">Hey {first}, it has been about a month.</p>
      <p style="color:#141414;font-size:16px;margin:0 0 22px;line-height:1.6;">The grill is still going, the fries still come out hot, and the shakes are still spun by hand. We would like to see you back at the counter.</p>
      <a href="https://flavor-isle.com/menu" style="text-decoration:none;display:block;margin:0 0 22px;"><img src="https://items-images-production.s3.us-west-2.amazonaws.com/files/b764a01145ba3e556049e4a6cd5e39b5333c599a/original.jpeg" alt="Flavor Isle cheeseburger" width="500" style="width:100%;max-width:500px;border-radius:16px;display:block;object-fit:cover;aspect-ratio:5/3;background:#f5edd6;" /></a>
      <p style="color:#141414;font-size:16px;margin:0 0 18px;line-height:1.6;">Here is 10% off your next online order. Put the code in when you check out.</p>
      
      <div style="border:2px dashed #C0392B;border-radius:14px;padding:20px;background:#FFF8E7;text-align:center;margin:0 0 20px;">
        <p style="color:#C0392B;font-family:'Oswald',Arial,sans-serif;font-size:14px;margin:0 0 6px;letter-spacing:2px;">YOUR CODE</p>
        <p style="color:#141414;font-family:'Oswald',Arial,sans-serif;font-size:30px;margin:0 0 4px;letter-spacing:3px;">WEMISSYOU30</p>
        <p style="color:#141414;font-family:'Oswald',Arial,sans-serif;font-size:17px;margin:0;letter-spacing:1px;">10% OFF YOUR ORDER</p>
        <p style="color:#6b6b6b;font-size:12px;margin:10px 0 0;line-height:1.5;">$10 minimum &middot; one use per customer &middot; good for 21 days<br>Online orders at flavor-isle.com</p>
      </div>
      <div style="text-align:center;margin:8px 0 26px;"><a href="https://flavor-isle.com/menu" style="display:inline-block;background:#C0392B;color:#fff;font-family:'Oswald',Arial,sans-serif;letter-spacing:2px;text-decoration:none;padding:18px 44px;border-radius:999px;font-size:18px;">Order now &rarr;</a></div>
      <p style="color:#141414;font-size:15px;margin:0 0 20px;line-height:1.6;">Open every day until 7. 103 N Main St in Smiths Grove, 0.7 miles off I-65 Exit 38.</p>
      <p style="color:#141414;font-size:16px;margin:0 0 4px;">Come hungry,</p><p style="color:#141414;font-size:16px;margin:0;">Smashie and the Flavor Isle crew</p>
      <p style="color:#999;font-size:12px;margin:22px 0 0;line-height:1.5;">You are getting this because you purchased from flavor-isle.com or in store. Do not want these emails? <a href="https://flavor-isle.com/unsubscribe?token=PERSONAL_LINK" style="color:#999;text-decoration:underline;">Unsubscribe</a>.</p>
    `;

const BODY_D60 = `
      <p style="color:#C0392B;font-family:'Oswald',Arial,sans-serif;font-size:13px;margin:0 0 6px;letter-spacing:3px;">IT HAS BEEN A WHILE</p>
      <p style="color:#141414;font-family:'Oswald',Arial,sans-serif;font-size:24px;margin:0 0 14px;letter-spacing:1px;">Hey {first}, your seat is still here.</p>
      <p style="color:#141414;font-size:16px;margin:0 0 22px;line-height:1.6;">It has been a few months since your last order, and that is too long. Same burgers, same hand-spun shakes, same folks behind the counter.</p>
      <table style="width:100%;border-collapse:separate;border-spacing:0;margin:0 0 24px;"><tr><td style="width:33.33%;vertical-align:top;padding:0 4px;"><a href="https://flavor-isle.com/menu" style="text-decoration:none;display:block;"><img src="https://items-images-production.s3.us-west-2.amazonaws.com/files/ad8d76bbb47a33f888d3be71567d319d94c65082/original.jpeg" alt="Bacon cheeseburger" width="100%" style="width:100%;border-radius:12px;display:block;object-fit:cover;aspect-ratio:1/1;background:#f5edd6;" /></a></td><td style="width:33.33%;vertical-align:top;padding:0 4px;"><a href="https://flavor-isle.com/menu" style="text-decoration:none;display:block;"><img src="https://items-images-production.s3.us-west-2.amazonaws.com/files/38a611076ccd03a8d951041f9f5419d835410fe0/original.jpeg" alt="Curly fries" width="100%" style="width:100%;border-radius:12px;display:block;object-fit:cover;aspect-ratio:1/1;background:#f5edd6;" /></a></td><td style="width:33.33%;vertical-align:top;padding:0 4px;"><a href="https://flavor-isle.com/menu" style="text-decoration:none;display:block;"><img src="https://items-images-production.s3.us-west-2.amazonaws.com/files/c59e1956e7aafd8972d0793828ed15ade1d4f3fa/original.jpeg" alt="Chocolate milkshake" width="100%" style="width:100%;border-radius:12px;display:block;object-fit:cover;aspect-ratio:1/1;background:#f5edd6;" /></a></td></tr></table>
      <p style="color:#141414;font-size:16px;margin:0 0 18px;line-height:1.6;">Here is 15% off your next online order to make the trip easy.</p>
      
      <div style="border:2px dashed #C0392B;border-radius:14px;padding:20px;background:#FFF8E7;text-align:center;margin:0 0 20px;">
        <p style="color:#C0392B;font-family:'Oswald',Arial,sans-serif;font-size:14px;margin:0 0 6px;letter-spacing:2px;">YOUR CODE</p>
        <p style="color:#141414;font-family:'Oswald',Arial,sans-serif;font-size:30px;margin:0 0 4px;letter-spacing:3px;">WEMISSYOU60</p>
        <p style="color:#141414;font-family:'Oswald',Arial,sans-serif;font-size:17px;margin:0;letter-spacing:1px;">15% OFF YOUR ORDER</p>
        <p style="color:#6b6b6b;font-size:12px;margin:10px 0 0;line-height:1.5;">$10 minimum &middot; one use per customer &middot; good for 21 days<br>Online orders at flavor-isle.com</p>
      </div>
      <div style="text-align:center;margin:8px 0 26px;"><a href="https://flavor-isle.com/menu" style="display:inline-block;background:#C0392B;color:#fff;font-family:'Oswald',Arial,sans-serif;letter-spacing:2px;text-decoration:none;padding:18px 44px;border-radius:999px;font-size:18px;">Order now &rarr;</a></div>
      <p style="color:#141414;font-size:15px;margin:0 0 20px;line-height:1.6;">Open every day until 7. 103 N Main St in Smiths Grove, 0.7 miles off I-65 Exit 38.</p>
      <p style="color:#141414;font-size:16px;margin:0 0 4px;">Come hungry,</p><p style="color:#141414;font-size:16px;margin:0;">Smashie and the Flavor Isle crew</p>
      <p style="color:#999;font-size:12px;margin:22px 0 0;line-height:1.5;">You are getting this because you purchased from flavor-isle.com or in store. Do not want these emails? <a href="https://flavor-isle.com/unsubscribe?token=PERSONAL_LINK" style="color:#999;text-decoration:underline;">Unsubscribe</a>.</p>
    `;

const BODY_D180 = `
      <p style="color:#C0392B;font-family:'Oswald',Arial,sans-serif;font-size:13px;margin:0 0 6px;letter-spacing:3px;">COME BACK AND SEE US</p>
      <p style="color:#141414;font-family:'Oswald',Arial,sans-serif;font-size:24px;margin:0 0 14px;letter-spacing:1px;">Hey {first}, it has been too long.</p>
      <p style="color:#141414;font-size:16px;margin:0 0 22px;line-height:1.6;">Long enough that we wanted to make it worth your drive. We are still right here on Main Street in Smiths Grove, still cooking everything to order, and still open until 7 every night.</p>
      <a href="https://flavor-isle.com/menu" style="text-decoration:none;display:block;margin:0 0 22px;"><img src="https://items-images-production.s3.us-west-2.amazonaws.com/files/1b6e0909b1fdbe33d4e2df41b1e87aee97b3f99a/original.jpeg" alt="Flavor Isle double cheeseburger" width="500" style="width:100%;max-width:500px;border-radius:16px;display:block;object-fit:cover;aspect-ratio:5/3;background:#f5edd6;" /></a>
      <p style="color:#141414;font-size:16px;margin:0 0 18px;line-height:1.6;">Take 20% off your next online order. That is the biggest one we send.</p>
      
      <div style="border:2px dashed #C0392B;border-radius:14px;padding:20px;background:#FFF8E7;text-align:center;margin:0 0 20px;">
        <p style="color:#C0392B;font-family:'Oswald',Arial,sans-serif;font-size:14px;margin:0 0 6px;letter-spacing:2px;">YOUR CODE</p>
        <p style="color:#141414;font-family:'Oswald',Arial,sans-serif;font-size:30px;margin:0 0 4px;letter-spacing:3px;">WEMISSYOU180</p>
        <p style="color:#141414;font-family:'Oswald',Arial,sans-serif;font-size:17px;margin:0;letter-spacing:1px;">20% OFF YOUR ORDER</p>
        <p style="color:#6b6b6b;font-size:12px;margin:10px 0 0;line-height:1.5;">$10 minimum &middot; one use per customer &middot; good for 21 days<br>Online orders at flavor-isle.com</p>
      </div>
      <div style="text-align:center;margin:8px 0 26px;"><a href="https://flavor-isle.com/menu" style="display:inline-block;background:#C0392B;color:#fff;font-family:'Oswald',Arial,sans-serif;letter-spacing:2px;text-decoration:none;padding:18px 44px;border-radius:999px;font-size:18px;">Order now &rarr;</a></div>
      <p style="color:#141414;font-size:15px;margin:0 0 20px;line-height:1.6;">Open every day until 7. 103 N Main St in Smiths Grove, 0.7 miles off I-65 Exit 38.</p>
      <p style="color:#141414;font-size:16px;margin:0 0 4px;">Come hungry,</p><p style="color:#141414;font-size:16px;margin:0;">Smashie and the Flavor Isle crew</p>
      <p style="color:#999;font-size:12px;margin:22px 0 0;line-height:1.5;">You are getting this because you purchased from flavor-isle.com or in store. Do not want these emails? <a href="https://flavor-isle.com/unsubscribe?token=PERSONAL_LINK" style="color:#999;text-decoration:underline;">Unsubscribe</a>.</p>
    `;

const BODIES = { d30: BODY_D30, d60: BODY_D60, d180: BODY_D180 };

// Same internal/unsafe list and logic as sendWinbackEmail. isEmailableCustomer
// is the shared rule that also rejects the foreign flavorisle.com domain.
const INTERNAL_EMAILS = new Set([
  'wesley@flavor-isle.com',
  'wesleyrbooker1@gmail.com',
  'test@example.com',
]);

function isInternalEmail(email) {
  return INTERNAL_EMAILS.has(email) || !isEmailableCustomer(email);
}

// First token of the name on their last order, but only when it reads like a
// person's first name: one word, a capital letter, then lowercase letters, an
// apostrophe or a hyphen. A handle ("jrtoms07"), a company ("ACNBradG"), an
// email or anything with digits falls back to 'friend' rather than greeting a
// customer by a name that is not theirs.
const FIRST_NAME = /^[A-Z][a-z'’-]{1,15}$/;

function firstNameFor(name) {
  const token = String(name || '').trim().split(/\s+/)[0];
  return FIRST_NAME.test(token) ? token : 'friend';
}

// split/join, not replace, so a name containing $ can never be read as a
// replacement pattern.
function renderBody(segment, firstName, unsubscribeToken) {
  return BODIES[segment].split('{first}').join(firstName).split('PERSONAL_LINK').join(unsubscribeToken);
}

export default async function (req: Request) {
  try {
    const base44 = createClientFromRequest(req);
    const input = await req.json().catch(() => ({}));

    // 1. Segment.
    const segment = String(input?.segment || '').trim();
    if (!SEGMENTS.includes(segment)) {
      return Response.json({ error: 'segment must be d30, d60 or d180' }, { status: 400 });
    }
    const recipients = Array.isArray(input?.recipients) ? input.recipients : null;
    if (!recipients) {
      return Response.json({ error: 'recipients must be an array' }, { status: 400 });
    }
    const dryRun = input?.dry_run === true;

    // GATE — real sends only. Missing or unreadable counts as not approved.
    if (!dryRun) {
      const settings = await getSmashieSettings(base44);
      if (settings?.winback_segments_approved !== true) {
        console.log('sendWinbackSegmentEmails: blocked — win-back segments are not approved.');
        return Response.json({ ok: true, skipped: true, reason: 'winback segments not approved' });
      }
    }

    // CODE — the email may only ever print the percent the record carries, so
    // the record has to carry exactly the number the approved copy prints.
    const promoRows = await base44.asServiceRole.entities.PromoCode.filter({ segment }).catch(() => []);
    const promo = (Array.isArray(promoRows) ? promoRows : []).find((row) => row?.segment === segment) || null;
    const expected = EXPECTED_PERCENT[segment];
    if (!promo) {
      return Response.json({ error: `No PromoCode row found for segment ${segment}; nothing sent` }, { status: 500 });
    }
    if (Number(promo.percent_off) !== expected) {
      return Response.json({
        error: `PromoCode ${promo.code} for segment ${segment} is ${promo.percent_off}% off, expected ${expected}%; nothing sent`,
      }, { status: 500 });
    }

    // 2. The customer directory — the guard that bounds this function.
    const directory = await loadWinbackCustomers(base44);

    // 4. Consent. A failed lookup holds every recipient: nothing sends.
    let subscriberConsent = null;
    let subscriberLookupFailed = false;
    try {
      subscriberConsent = await loadSubscriberConsent(base44);
    } catch (error) {
      subscriberLookupFailed = true;
      console.error('Subscriber consent lookup failed — holding every recipient:', error.message);
    }

    // 8. Unsubscribe tokens. A marketing email never goes out without one.
    const tokenByEmail = new Map();
    if (!subscriberLookupFailed) {
      const subscriberRows = await readAllRecords((options) =>
        base44.asServiceRole.entities.EmailSubscriber.list(options)
      ).catch((error) => {
        console.error('Subscriber token lookup failed:', error.message);
        return [];
      });
      for (const row of subscriberRows) {
        const email = normalizeEmail(row?.email);
        const token = String(row?.unsubscribe_token || '').trim();
        if (email && token && !tokenByEmail.has(email)) tokenByEmail.set(email, token);
      }
    }

    // 5. Block list, read once per run.
    const blockFilter = await loadBlockFilter(base44);

    // 7. One win-back per address per 90 days.
    const ninetyDaysAgo = Date.now() - 90 * 24 * 60 * 60 * 1000;
    const recentWinback = new Set();
    try {
      const logged = await readAllRecords((options) =>
        base44.asServiceRole.entities.LoyaltyEmail.filter({ email_type: 'winback' }, options)
      );
      for (const row of logged) {
        const at = new Date(row?.sent_at || row?.created_date || 0).getTime();
        if (Number.isFinite(at) && at >= ninetyDaysAgo) recentWinback.add(normalizeEmail(row?.customer_email));
      }
    } catch (error) {
      console.error('Win-back history lookup failed, sending unfiltered:', error.message);
    }

    const heldByReason = {};
    const hold = (reason) => { heldByReason[reason] = (heldByReason[reason] || 0) + 1; };
    const toSend = [];

    for (const raw of recipients) {
      const email = normalizeEmail(raw?.email);
      const entry = email ? directory.get(email) : null;
      if (!entry) { hold('not_a_customer'); continue; }
      if (winbackSegmentFor(entry.created) !== segment) { hold('wrong_segment'); continue; }
      if (isInternalEmail(email)) { hold('internal'); continue; }
      if (subscriberLookupFailed) { hold('subscriber_lookup_failed'); continue; }
      const consentHold = subscriberConsent?.holdReason(email);
      if (consentHold) { hold(consentHold); continue; }
      if (blockFilter.hasEmail(email) || blockFilter.hasPhone(entry.order?.customer_phone)) { hold('blocked'); continue; }
      const cap = await canSendMarketingEmail(base44, email);
      if (!cap?.ok) { hold('marketing_cap'); continue; }
      if (recentWinback.has(email)) { hold('recent_winback'); continue; }
      const token = tokenByEmail.get(email);
      if (!token) { hold('no_unsubscribe_link'); continue; }
      toSend.push({
        email,
        firstName: firstNameFor(entry.order?.customer_name),
        token,
        orderId: entry.order?.id || null,
      });
    }

    if (dryRun) {
      return Response.json({
        ok: true,
        dry_run: true,
        segment,
        found: recipients.length,
        would_send: toSend.length,
        held: recipients.length - toSend.length,
        held_by_reason: heldByReason,
        sample: toSend.slice(0, 5).map((r) => ({
          to: r.email,
          subject: SUBJECTS[segment](r.firstName),
          html: brandedEmailHtml(renderBody(segment, r.firstName, r.token)),
        })),
      });
    }

    const resend = new Resend(Deno.env.get('RESEND_API_KEY'));
    const skippedByReason = { ...heldByReason };
    let processed = 0;
    let armed = false;

    for (const recipient of toSend) {
      const subject = SUBJECTS[segment](recipient.firstName);
      const html = brandedEmailHtml(renderBody(segment, recipient.firstName, recipient.token));
      try {
        const { error } = await resend.emails.send({ from: FROM, to: recipient.email, subject, html });
        if (error) {
          console.error('Win-back send rejected:', recipient.email, error?.message);
          skippedByReason.send_failed = (skippedByReason.send_failed || 0) + 1;
          continue;
        }
      } catch (error) {
        console.error('Win-back send exception:', recipient.email, error.message);
        skippedByReason.send_failed = (skippedByReason.send_failed || 0) + 1;
        continue;
      }

      processed += 1;
      await base44.asServiceRole.entities.LoyaltyEmail.create({
        email_type: 'winback',
        customer_email: recipient.email,
        ...(recipient.orderId ? { order_id: recipient.orderId } : {}),
        points_granted: 0,
        sent_at: new Date().toISOString(),
      }).catch((error) => console.error('Win-back log write failed:', recipient.email, error.message));

      // The code's 21 days start with the first accepted send of this run.
      if (!armed) {
        await armWinbackCodeForSegment(base44, segment);
        armed = true;
      }
    }

    return Response.json({
      ok: true,
      found: recipients.length,
      processed,
      skipped: recipients.length - processed,
      skipped_by_reason: skippedByReason,
    });
  } catch (error) {
    console.error('sendWinbackSegmentEmails failed:', error.message);
    return Response.json({ error: error.message }, { status: 500 });
  }
}