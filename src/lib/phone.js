// One place that decides whether a typed phone number is a real US number.
// An iPhone turns a typed hyphen into an en dash, and a number pasted from a
// contact card often carries a non-breaking hyphen or space, so a real number
// used to fail the checkout form and, with Star Rewards ticked, stop the order.

const DASHES = /[\u2010\u2011\u2012\u2013\u2014\u2015\u2212]/g;
const SPACES = /[\u00a0\u2007\u202f\u2009\u200a]/g;

// Returns the digits only, or '' when the field holds something a phone number
// cannot hold (a letter, a stray word, nothing at all).
export function normalizePhone(raw) {
  const text = String(raw == null ? '' : raw).trim();
  if (!text) return '';
  if (/[a-z]/i.test(text)) return '';
  const cleaned = text.replace(DASHES, '-').replace(SPACES, ' ').replace(/[\s().-]/g, '');
  const digits = cleaned.replace(/^\+/, '');
  return /^\d+$/.test(digits) ? digits : '';
}

// Ten digits, or eleven beginning with 1. Nothing else counts as a US number.
export function isUsPhone(raw) {
  const digits = normalizePhone(raw);
  if (/^\d{10}$/.test(digits)) return true;
  return /^1\d{10}$/.test(digits);
}

// The number as we store and dial it: ten digits, no punctuation.
export function usPhoneDigits(raw) {
  const digits = normalizePhone(raw);
  return /^1\d{10}$/.test(digits) ? digits.slice(1) : digits;
}