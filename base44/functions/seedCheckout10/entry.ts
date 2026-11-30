import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';

// Issue #380 — the one-time seed for the CHECKOUT10 service-recovery code.
//
// The PromoCode entity is admin-only, so the record cannot be written from a
// build step. This function is the write: no parameters, no input of any kind,
// and idempotent — it either finds the code or creates it switched OFF. An
// existing record is never modified, so a second call can do nothing at all.
// The code is switched on from the admin screen at the moment the six emails
// go out, never before.
const RECORD = {
  code: 'CHECKOUT10',
  description: 'Service recovery, six customers whose checkout our site stopped (issue #380)',
  percent_off: 0,
  amount_off: 10,
  min_subtotal: 0,
  expires_at: '2026-12-29T23:59:59Z',
  max_redemptions: 6,
  per_customer_limit: 1,
  is_active: false,
  times_redeemed: 0,
};

export default async function (req: Request): Promise<Response> {
  try {
    const base44 = createClientFromRequest(req);
    const rows = await base44.asServiceRole.entities.PromoCode.filter({ code: RECORD.code }).catch(() => []);
    const existing = (Array.isArray(rows) ? rows : []).find(
      (row: any) => String(row?.code || '').trim().toUpperCase() === RECORD.code,
    );
    if (existing) {
      return Response.json({ ok: true, created: false, promo: existing });
    }
    const promo = await base44.asServiceRole.entities.PromoCode.create(RECORD);
    return Response.json({ ok: true, created: true, promo });
  } catch (error) {
    console.error('CHECKOUT10 seed failed:', (error as Error).message);
    return Response.json({ ok: false, error: (error as Error).message }, { status: 500 });
  }
}
