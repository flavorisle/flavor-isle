// Meta Pixel event helpers.
//
// The pixel base script and its init are injected by the platform on the served
// app, so window.fbq already exists there and PageView already fires on every
// page load. Nothing here loads, initialises or sends PageView.
//
// Purchase and CompleteRegistration are never sent from app code: Base44 sends
// both server-side through Meta's Conversions API, and a browser call for
// either would double-count the conversion.
//
// Every helper fires the browser call AND base44.analytics.track with the SAME
// event_id, so Meta counts one conversion even when the browser call is blocked
// by an ad blocker or iOS tracking limits. Helpers no-op in the sandbox preview
// (no fbq) and until the visitor grants marketing consent.
import { base44 } from '@/api/base44Client';

const CURRENCY = 'USD';
const CONSENT_KEY = 'flavor_isle_consent_v1';

function hasConsent() {
  try {
    return localStorage.getItem(CONSENT_KEY) === 'granted';
  } catch {
    return false;
  }
}

// A FRESH id on every fire: Meta drops a later event repeating an id it already
// saw, so a constant or an id derived from the item would collapse repeats.
function newEventId() {
  try {
    return crypto.randomUUID();
  } catch {
    return `evt-${Date.now()}-${Math.random().toString(36).slice(2)}`;
  }
}

function fire(eventName, fbqParams, analyticsProps) {
  if (typeof window === 'undefined') return;
  if (!hasConsent()) return;

  const eventId = newEventId();

  if (typeof window.fbq === 'function') {
    try {
      window.fbq('track', eventName, fbqParams, { eventID: eventId });
    } catch {
      /* never let analytics throw into the UI */
    }
  }

  try {
    base44.analytics.track({
      eventName,
      properties: {
        ...analyticsProps,
        _meta: { event_id: eventId, ...(window.__b44MetaCtx?.() || {}) },
      },
    });
  } catch {
    /* never let analytics throw into the UI */
  }
}

// ── Item mappers (from the GA4 item shape) ──

function ga4ToContents(items) {
  return (items || []).map((i) => ({
    id: String(i.item_id || ''),
    quantity: Number(i.quantity) || 1,
    item_price: Number(i.price) || 0,
  }));
}

function ga4ToContentIds(items) {
  return (items || []).map((i) => String(i.item_id || ''));
}

function totalQuantity(items) {
  return (items || []).reduce((s, i) => s + (Number(i.quantity) || 1), 0);
}

// ── Events ──

export function fbqViewContent(item, value) {
  const amount = value ?? (Number(item.price) || 0);
  const ids = ga4ToContentIds([item]);
  fire(
    'ViewContent',
    { content_ids: ids, content_type: 'product', content_name: item.item_name, value: amount, currency: CURRENCY },
    {
      content_ids: ids.join(','),
      content_name: item.item_name,
      content_category: item.item_category,
      value: amount,
      currency: CURRENCY,
    },
  );
}

export function fbqAddToCart(item, value) {
  const amount = value ?? Number(((item.price || 0) * (item.quantity || 1)).toFixed(2));
  const ids = ga4ToContentIds([item]);
  fire(
    'AddToCart',
    {
      content_ids: ids,
      content_type: 'product',
      content_name: item.item_name,
      value: amount,
      currency: CURRENCY,
      contents: ga4ToContents([item]),
    },
    {
      content_ids: ids.join(','),
      content_name: item.item_name,
      content_category: item.item_category,
      value: amount,
      currency: CURRENCY,
      num_items: totalQuantity([item]),
    },
  );
}

export function fbqInitiateCheckout(items, value) {
  const ids = ga4ToContentIds(items);
  fire(
    'InitiateCheckout',
    { value, currency: CURRENCY, num_items: totalQuantity(items), content_ids: ids, contents: ga4ToContents(items) },
    { value, currency: CURRENCY, num_items: totalQuantity(items), content_ids: ids.join(',') },
  );
}

// A contact / enquiry form submitted successfully. No amount is collected, so
// no value is sent rather than a zero that would flatten reported return.
export function fbqLead(contentName, contentCategory) {
  const details = { content_name: contentName, content_category: contentCategory };
  fire('Lead', details, details);
}