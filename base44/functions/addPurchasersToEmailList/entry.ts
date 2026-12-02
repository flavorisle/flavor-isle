// Issue #396 — put customers who have actually bought from Flavor Isle onto the
// email list, so the win-back email can carry a real one-click opt-out.
//
// Wesley, Dec 2 2026: "if they are not on the email list ... add you receiving
// this email because you purchased from flavor-isle.com or in store".
//
// The basis for every row is a real purchase: an address is only added when it
// is already in the customer directory, meaning it has a paid or completed
// order online or in store. That guard is what stops an arbitrary address from
// being subscribed, so it is never skipped.
//
// This function never edits an existing subscriber row. An address that already
// has one is reported with the status it already holds — unsubscribed, bounced
// and pending rows are left exactly as they are, and nobody is re-activated.

import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { normalizeEmail, isEmailableCustomer } from '../../shared/emailSafety.ts';
import { analyzeEmail } from '../../shared/emailValidation.ts';
import { loadWinbackCustomers } from '../../shared/winbackAudience.ts';
import { readAllRecords } from '../../shared/readAll.ts';

// Same internal/unsafe list and logic as sendWinbackSegmentEmails and
// sendWinbackEmail. isEmailableCustomer is the shared rule that also rejects
// the foreign flavorisle.com domain and the order placeholders.
const INTERNAL_EMAILS = new Set([
  'wesley@flavor-isle.com',
  'wesleyrbooker1@gmail.com',
  'test@example.com',
]);

function isInternalEmail(email) {
  return INTERNAL_EMAILS.has(email) || !isEmailableCustomer(email);
}

// Same generator subscribeEmail uses, so a token minted here is indistinguishable
// from one minted by the public signup form.
function newToken() {
  return crypto.randomUUID() + Math.random().toString(36).slice(2);
}

const DESCRIPTION =
  'Added Dec 2, 2026 from the purchase record: bought from Flavor Isle online or in store. Win-back email sent with a one-click opt-out.';

export default async function (req: Request) {
  try {
    const base44 = createClientFromRequest(req);
    const input = await req.json().catch(() => ({}));

    const emails = Array.isArray(input?.emails) ? input.emails : null;
    if (!emails) {
      return Response.json({ error: 'emails must be an array' }, { status: 400 });
    }
    const source = String(input?.source || '').trim() || 'purchase';
    const dryRun = input?.dry_run === true;

    // Read once, up front: the customer directory and every existing subscriber
    // row. Both are the whole basis for the decision on each address.
    const directory = await loadWinbackCustomers(base44);

    const existingByEmail = new Map();
    const subscriberRows = await readAllRecords((options) =>
      base44.asServiceRole.entities.EmailSubscriber.list(options)
    );
    for (const row of subscriberRows) {
      const email = normalizeEmail(row?.email);
      if (email && !existingByEmail.has(email)) existingByEmail.set(email, row);
    }

    const skippedByReason = {};
    const skip = (reason) => { skippedByReason[reason] = (skippedByReason[reason] || 0) + 1; };
    const toAdd = [];
    const existingStatus = {};
    const seen = new Set();

    for (const raw of emails) {
      const analysis = analyzeEmail(String(raw ?? ''));
      const email = normalizeEmail(analysis.normalized);
      if (!analysis.ok || analysis.code === 'blocked_typo_tld') { skip('bad_address'); continue; }

      // The same address twice in one call would otherwise create two rows.
      if (seen.has(email)) { skip('duplicate'); continue; }
      seen.add(email);

      // 2. Internal / unsafe addresses.
      if (isInternalEmail(email)) { skip('internal'); continue; }

      // 3. Must be a real customer: a paid or completed order online or in store.
      if (!directory.get(email)) { skip('not_a_customer'); continue; }

      // 4. Never touch an existing row — report the status it already has.
      const existing = existingByEmail.get(email);
      if (existing) {
        skip('exists');
        existingStatus[email] = existing.status || '';
        continue;
      }

      toAdd.push(email);
    }

    if (dryRun) {
      return Response.json({
        ok: true,
        dry_run: true,
        found: emails.length,
        would_add: toAdd.length,
        skipped_by_reason: skippedByReason,
        would_add_emails: toAdd,
      });
    }

    // 5. Create, one address at a time. One bad row never fails the run.
    const addedEmails = [];
    for (const email of toAdd) {
      try {
        await base44.asServiceRole.entities.EmailSubscriber.create({
          email,
          status: 'active',
          source,
          subscribed_at: new Date().toISOString(),
          unsubscribe_token: newToken(),
          description: DESCRIPTION,
        });
        addedEmails.push(email);
      } catch (error) {
        console.error('addPurchasersToEmailList: create failed for', email, error?.message);
        skip('write_failed');
      }
    }

    return Response.json({
      ok: true,
      added: addedEmails.length,
      skipped_by_reason: skippedByReason,
      added_emails: addedEmails,
      existing_status: existingStatus,
    });
  } catch (error) {
    console.error('addPurchasersToEmailList failed:', error?.message);
    return Response.json({ error: error?.message }, { status: 500 });
  }
}