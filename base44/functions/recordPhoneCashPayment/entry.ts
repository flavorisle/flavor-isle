import { createClientFromRequest } from 'npm:@base44/sdk@0.8.52';
import { requireAdmin } from '../../shared/requireAdmin.ts';
import { settleCashPickupPayment } from '../../shared/settleCashPickupPayment.ts';
import { pushOrderToSquareAndKitchen } from '../../shared/fulfillOrder.ts';

export default async function(req) {
  try {
    const base44 = createClientFromRequest(req);
    const auth = await requireAdmin(base44);
    if (auth.error) return auth.error;
    const body = await req.json();
    if (!body.order_id || body.cash_received !== true) return Response.json({ error: 'Select an order and confirm cash has been received.' }, { status: 400 });
    let order = await base44.asServiceRole.entities.Order.get(body.order_id);
    if (!order?.pay_cash_on_pickup || order.order_type !== 'pickup') return Response.json({ error: 'This is not a cash pickup order.' }, { status: 400 });
    if (order.status === 'cancelled' || order.payment_status === 'refunded') return Response.json({ error: 'This order cannot accept payment.' }, { status: 409 });
    if (!order.square_order_id) {
      // A sync claim left behind by an earlier failed push makes every retry a
      // silent no-op (the push is skipped while the claim still looks fresh),
      // which is what left order #554668 unable to record cash. There is no
      // Square order to protect here, so clear it: createSquareOrder's
      // per-order idempotency key still stops a duplicate ticket in Square.
      try {
        await base44.asServiceRole.entities.Order.update(order.id, { square_sync_claimed_at: null });
      } catch (claimErr) {
        console.warn('Could not clear the Square sync claim:', claimErr.message);
      }
      let push = await pushOrderToSquareAndKitchen(base44, order);
      order = await base44.asServiceRole.entities.Order.get(order.id);
      // One retry inside the same tap, so a passing Square hiccup does not cost
      // the crew a second attempt.
      if (!order.square_order_id) {
        await new Promise((resolve) => setTimeout(resolve, 800));
        push = await pushOrderToSquareAndKitchen(base44, order);
        order = await base44.asServiceRole.entities.Order.get(order.id);
      }
      if (!order.square_order_id) {
        const reason = push?.squareError ? ` Square said: ${push.squareError}` : '';
        return Response.json({ error: `Square would not accept this order, so the cash cannot be recorded against it yet.${reason}` }, { status: 503 });
      }
    }
    const paid = await settleCashPickupPayment(base44, order, true);
    return Response.json({ success: paid.payment_status === 'paid', message: 'Cash payment recorded in Square.', payment_status: paid.payment_status });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}