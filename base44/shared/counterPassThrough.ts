// Issue #93 (B2): the counter pass-through list.
//
// Numbers the crew wants rung straight at the counter instead of being handled
// by Smashie. Enforced on inbound calls in smashieSipIncoming (Live/SIP
// pipeline) and twilioVoiceWebhook (Twilio pipeline).
//
// Two rules hold at both call sites:
//   • the block list always wins — a number on both lists is blocked; and
//   • pass-through applies only while the store is OPEN, so a closed store
//     still runs the normal closed flow.
import { normalizePhone, findBlock } from './blockedContacts.ts';
import { getPhysicalStoreStatus } from './storeState.ts';
import { createReadCache } from './readCache.ts';

// Read on every inbound call, edited rarely: one read a minute serves them all.
const cachedPassThrough = createReadCache();

// Returns the matching active pass-through record, or null. Matched on the
// last 10 digits, exactly like the block list.
export async function findPassThrough(base44, phone) {
  const want = normalizePhone(phone);
  if (!want) return null;

  const rows = await cachedPassThrough(() =>
    base44.asServiceRole.entities.CounterPassThrough.filter({ is_active: true }));
  return (rows || []).find((row) => normalizePhone(row.phone) === want) || null;
}

// True when the caller should skip Smashie and ring the counter. A failed
// lookup returns false, so a caller is never dropped or misrouted because a
// database read hiccupped.
export async function isPassThrough(base44, phone) {
  try {
    return !!(await findPassThrough(base44, phone));
  } catch (error) {
    console.error('Pass-through lookup failed, treating the caller as a normal call:', error.message);
    return false;
  }
}

// A pass-through caller must never hear Smashie — not even the fixed hello — so
// this check runs BEFORE any greeting is played. Same two rules as the call
// sites: the block list wins, and the doors must be physically open (hours,
// closure, 24/7 override), independent of online ordering or Smashie's phone
// switches. Any failure returns false so nobody is misrouted by a hiccup.
export async function isSilentPassThrough(base44, phone) {
  try {
    if (!phone) return false;
    if (!(await getPhysicalStoreStatus(base44)).open) return false;
    if (await findBlock(base44, { phone })) return false;
    return await isPassThrough(base44, phone);
  } catch (error) {
    console.error('Pass-through greeting check failed, treating the caller as a normal call:', error.message);
    return false;
  }
}

// The hand-off itself: ring the counter number straight away. No Play, no Say,
// no hold music and no press-1 screen — the caller is simply transferred.
export function passThroughResponse() {
  const raw = Deno.env.get('COUNTER_PHONE_NUMBER') || '2705634618';
  const digits = String(raw).replace(/\D/g, '');
  const counter = digits.length === 10 ? `+1${digits}` : `+${digits}`;
  return new Response(
    `<?xml version="1.0" encoding="UTF-8"?><Response><Dial timeout="180" answerOnBridge="true">${counter}</Dial></Response>`,
    { headers: { 'Content-Type': 'text/xml' } },
  );
}