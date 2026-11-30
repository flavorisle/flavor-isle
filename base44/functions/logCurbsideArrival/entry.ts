import { createClientFromRequest } from 'npm:@base44/sdk@0.8.44';
import twilio, { Twilio } from 'npm:twilio@5.3.3';
import { withRelayKey } from '../../shared/internalRelay.ts';

// Logs a curbside arrival from the order status page and notifies the kitchen.
// The primary path hands the arrival to the Insights agent, which places a
// two-way call to the counter phone: it asks who answered, reads the arrival
// out, then asks whether the order is ready or how long it needs and writes the
// answer back onto this order. Special notes (extra ketchup, napkins, etc.) get
// their own clearly-spoken section, and the whole announcement repeats once so
// the crew can't miss it.
// Spoken text is built from customer-typed fields, so keep them to one short,
// plain line — no control characters, no newlines, nothing that could turn the
// kitchen announcement into the caller's own message.
function cleanField(value, max) {
  return String(value || '')
    .replace(/[\u0000-\u001F\u007F]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, max);
}

// One announcement per order every few minutes: a customer can re-request a
// while later, but an order number cannot be used to hammer the counter phone.
const ANNOUNCE_COOLDOWN_MS = 5 * 60 * 1000;

// The Insights agent's two-way relay. It calls the counter, collects the
// employee's name and the ready time, and writes them back onto this order.
const RELAY_URL = 'https://flavor-isle-insights-agent-44d8cc53.base44.app/functions/startCurbsideRelay';
const RELAY_TIMEOUT_MS = 10_000;

// One-way kitchen announcement in Smashie's voice: the fallback used when the
// two-way relay cannot be started.
async function announceArrivalToKitchen(order, cleanZone, vehicle, cleanNotes) {
  // Spoken announcement — order number read digit by digit so it's clear.
  const spokenOrderNumber = String(order.order_number).split('').join(', ');
  let announcement =
    `Heads up crew, curbside arrival! Order number ${spokenOrderNumber}. ` +
    `Customer: ${order.customer_name || 'unknown'}. ` +
    `Parked at ${cleanZone || 'an unspecified zone'}. ` +
    `Vehicle: ${vehicle || 'not specified'}. `;
  if (cleanNotes) {
    announcement += `Special notes: ${cleanNotes}. `;
  }
  announcement += `Run it out!`;

  // Speak in Smashie's voice via the TTS endpoint, and repeat once.
  const ttsUrl = new URL('https://flavor-isle.com/functions/smashieTts');
  ttsUrl.searchParams.set('text', announcement);
  withRelayKey(ttsUrl);
  const VoiceResponse = twilio.twiml.VoiceResponse;
  const twiml = new VoiceResponse();
  twiml.play({}, ttsUrl.toString());
  twiml.pause({ length: 1 });
  twiml.play({}, ttsUrl.toString());
  twiml.hangup();

  const client = new Twilio(
    Deno.env.get('TWILIO_ACCOUNT_SID'),
    Deno.env.get('TWILIO_AUTH_TOKEN')
  );

  await client.calls.create({
    from: Deno.env.get('TWILIO_PHONE_NUMBER'),
    to: Deno.env.get('COUNTER_PHONE_NUMBER') || '+12705634618', // Counter phone (falls back to main line)
    twiml: twiml.toString(),
  });
}

export default async function(req) {
  try {
    const base44 = createClientFromRequest(req);
    // A request that carries no body makes this read throw ("Unexpected end of
    // JSON input"), which would land in the general handler as a raw technical
    // error. Fall back to an empty body so such a request gets the plain
    // "Missing order_number" answer below instead.
    const body = await req.json().catch(() => ({}));
    const { order_number, zone, car_color, car_make, car_model, notes } = body;

    if (!order_number) {
      return Response.json({ error: 'Missing order_number' }, { status: 400 });
    }

    // Validate the order actually exists before notifying anyone.
    const orders = await base44.asServiceRole.entities.Order.filter({ order_number: String(order_number) });
    const order = orders?.[0];
    if (!order) {
      return Response.json({ error: 'Order not found' }, { status: 404 });
    }

    // Proof of possession. Order numbers are six digits and enumerable, so the
    // number alone is not evidence that the caller owns the order — it used to be
    // enough to ring the counter phone and have chosen text read out to the crew.
    // The caller must also know the phone or email the order was placed with.
    const contact = String(body?.contact || '').trim();
    const contactDigits = contact.replace(/\D/g, '').slice(-10);
    const orderPhoneDigits = String(order.customer_phone || '').replace(/\D/g, '').slice(-10);
    const contactEmail = contact.toLowerCase();
    const orderEmail = String(order.customer_email || '').toLowerCase().trim();
    const phoneProved = contactDigits.length === 10 && orderPhoneDigits.length === 10 && contactDigits === orderPhoneDigits;
    const emailProved = contactEmail.includes('@') && !!orderEmail && contactEmail === orderEmail;
    if (!phoneProved && !emailProved) {
      return Response.json({ error: 'Confirm the phone number or email this order was placed with so we know it is you.' }, { status: 403 });
    }

    // Only a live curbside order may ring the kitchen, and only once per
    // cooldown — otherwise anyone could trigger repeated counter calls for
    // random order numbers and have chosen text read out loud.
    if (order.pickup_method !== 'curbside') {
      return Response.json({ error: 'This order is not a curbside pickup' }, { status: 400 });
    }
    if (['cancelled', 'completed', 'delivered'].includes(order.status)) {
      return Response.json({ error: 'This order is no longer active' }, { status: 400 });
    }
    const previousArrival = order.arrival_details?.arrived_at
      ? new Date(order.arrival_details.arrived_at).getTime()
      : 0;
    if (previousArrival && Date.now() - previousArrival < ANNOUNCE_COOLDOWN_MS) {
      return Response.json({ success: true, arrived_at: order.arrival_details.arrived_at, already: true });
    }

    const arrivedAt = new Date().toISOString();
    const cleanNotes = cleanField(notes, 200);
    const cleanZone = cleanField(zone, 40);
    const cleanColor = cleanField(car_color, 30);
    const cleanMake = cleanField(car_make, 30);
    const cleanModel = cleanField(car_model, 30);

    // Persist arrival on the order so admins can see it in the dashboard. The
    // relay starts out as pending: the order page tells the customer Smashie is
    // calling the crew until the agent reports back.
    const arrivalDetails = {
      arrived_at: arrivedAt,
      zone: cleanZone,
      car_color: cleanColor,
      car_make: cleanMake,
      car_model: cleanModel,
      notes: cleanNotes,
      relay_status: 'pending',
      relay_at: arrivedAt,
    };
    await base44.asServiceRole.entities.Order.update(order.id, { arrival_details: arrivalDetails });

    const vehicle = [cleanColor, cleanMake, cleanModel].filter(Boolean).join(' ');

    // Ask the Insights agent to place the two-way call to the counter. A failure
    // here is not the customer's problem: fall back to the one-way announcement.
    let relayStarted = false;
    try {
      const relayResponse = await fetch(RELAY_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          order_number: order.order_number,
          customer_name: order.customer_name,
          zone: cleanZone,
          vehicle,
          notes: cleanNotes,
        }),
        signal: AbortSignal.timeout(RELAY_TIMEOUT_MS),
      });
      relayStarted = relayResponse.ok;
      if (!relayStarted) {
        console.error(`Relay webhook failed (${relayResponse.status}); fell back to one-way announcement`);
      }
    } catch (error) {
      console.error('Relay webhook failed; fell back to one-way announcement:', error.message);
    }

    if (!relayStarted) {
      await announceArrivalToKitchen(order, cleanZone, vehicle, cleanNotes);
      await base44.asServiceRole.entities.Order.update(order.id, {
        arrival_details: { ...arrivalDetails, relay_status: 'fallback_announced' },
      });
    }

    console.log(`Curbside arrival logged for order #${order.order_number}, zone: ${zone}, notes: ${cleanNotes || 'none'}`);
    return Response.json({ success: true, arrived_at: arrivedAt });
  } catch (error) {
    console.error('logCurbsideArrival error:', error.message);
    return Response.json({ error: error.message }, { status: 500 });
  }
}