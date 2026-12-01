import { createClientFromRequest } from 'npm:@base44/sdk@0.8.40';
import { chicagoParts, todayChicago } from '../../shared/busynessTime.ts';
import { maintenanceGate } from '../../shared/maintenanceGate.ts';

const SQUARE_VERSION = '2026-09-16';
const FULL_LOOKBACK_DAYS = 90;
const MAX_ORDERS = 20000;
// Live pull covers the full 8-hour pulse window, so the count for every hour it
// touches is a real count and not a partial one.
const LIVE_LOOKBACK_HOURS = 8;
// BusyPulse only needs to outlive the live level's 60-minute lookback with room
// for the level hold; rows past this are pruned on every run.
const PULSE_KEEP_HOURS = 8;

export default async function(req) {
  try {
    const base44 = createClientFromRequest(req);
    const body = await req.json().catch(() => ({}));
    const mode = body && body.mode === 'live' ? 'live' : 'full';

    // Admin / relay-key callers run it on demand. The platform-scheduled path is
    // held to one run per cadence window — five minutes for the live pull, six
    // hours for the full-day profile rebuild — so an anonymous caller cannot loop
    // Square order pulls. A window that is claimed still does the work, so the data
    // is refreshed either way and the next real schedule is never starved.
    const gate = await maintenanceGate(base44, req, body, {
      functionName: mode === 'live' ? 'syncSquareBusynessLive' : 'syncSquareBusynessProfile',
      windowMs: mode === 'live' ? 5 * 60 * 1000 : 6 * 60 * 60 * 1000,
    });
    if (!gate.ok) return gate.error;

    const connection = await base44.asServiceRole.connectors.getConnection('square');
    if (!connection || !connection.accessToken) {
      return Response.json({ error: 'Square not connected' }, { status: 400 });
    }
    const headers = {
      Authorization: `Bearer ${connection.accessToken}`,
      'Square-Version': SQUARE_VERSION,
      'Content-Type': 'application/json',
    };

    // Resolve location id (from connector config, else first merchant location).
    let locationId = connection.connectionConfig && connection.connectionConfig.locationId;
    if (!locationId) {
      const locRes = await fetch('https://connect.squareup.com/v2/locations', { headers });
      const locData = await locRes.json();
      locationId = locData && locData.locations && locData.locations[0] && locData.locations[0].id;
    }
    if (!locationId) return Response.json({ error: 'Could not resolve Square location' }, { status: 500 });

    const nowMs = Date.now();
    const pullStart = new Date(nowMs - (mode === 'live' ? LIVE_LOOKBACK_HOURS * 3600000 : FULL_LOOKBACK_DAYS * 86400000)).toISOString();
    const today = todayChicago();
    const todayCounts = {};          // hour -> order count today
    const profileBuckets = {};       // `${weekday}-${hour}` -> { total, perDay{ dateKey -> count } }
    const pulses = [];               // every pulled order: { sq_order_id, order_at }
    let ordersPulled = 0;
    let cursor = null;

    do {
      const sqBody = {
        location_ids: [locationId],
        limit: 1000,
        query: {
          filter: { date_time_filter: { created_at: { start_at: pullStart } } },
          sort: { sort_field: 'CREATED_AT', sort_order: 'ASC' },
        },
      };
      if (cursor) sqBody.cursor = cursor;

      const res = await fetch('https://connect.squareup.com/v2/orders/search', {
        method: 'POST', headers, body: JSON.stringify(sqBody),
      });
      const data = await res.json().catch(() => null);

      // A failed page makes the whole pull incomplete: writing what we have would
      // under-count the hour and drop real orders from the pulses, so nothing is
      // written and the run reports the failure instead.
      //
      // Square answers a window with NO orders using a bare `{}` (HTTP 200)
      // instead of an empty `orders` array, so an empty result is a quiet window,
      // not a failure — treating it as one failed every run while the store was
      // closed. Only a non-2xx, an unparseable body, or an `errors` payload aborts.
      if (!res.ok || !data || (Array.isArray(data.errors) && data.errors.length)) {
        const detail = JSON.stringify((data && (data.errors || data)) || {}).slice(0, 300);
        const message = `Square order search failed (${res.status}): ${detail}`;
        console.error('syncSquareBusyness:', message);
        return Response.json({ error: message }, { status: 502 });
      }

      const orders = Array.isArray(data.orders) ? data.orders : [];
      for (let i = 0; i < orders.length; i++) {
        const o = orders[i];
        if (!o.created_at) continue;
        if (o.id) pulses.push({ sq_order_id: o.id, order_at: o.created_at });
        const p = chicagoParts(o.created_at);
        if (p.dateKey === today.dateKey) todayCounts[p.hour] = (todayCounts[p.hour] || 0) + 1;
        if (mode === 'full') {
          const k = p.weekday + '-' + p.hour;
          if (!profileBuckets[k]) profileBuckets[k] = { total: 0, perDay: {} };
          profileBuckets[k].total += 1;
          profileBuckets[k].perDay[p.dateKey] = (profileBuckets[k].perDay[p.dateKey] || 0) + 1;
        }
      }
      ordersPulled += orders.length;
      cursor = data.cursor || null;
    } while (cursor && ordersPulled < MAX_ORDERS);

    // ---- Upsert today's HourlyCount rows ----
    // 'full' mode refreshes all 24 hours of today. 'live' mode only writes an hour
    // the pull saw from its first minute; the hour the pull started in is partial,
    // so its stored count may only be raised, never lowered. No live write ever
    // puts an hour below what is already stored.
    const existingHC = await base44.asServiceRole.entities.HourlyCount.filter({ date: today.dateKey });
    const hcIds = {};
    const hcStored = {};
    (existingHC || []).forEach(h => {
      hcIds[h.hour] = h.id;
      hcStored[h.hour] = Number(h.order_count) || 0;
    });

    const pullStartParts = chicagoParts(pullStart);
    const partialHour = pullStartParts.dateKey === today.dateKey ? pullStartParts.hour : null;
    const coversWholeHour = (h) => pullStartParts.dateKey < today.dateKey || h > pullStartParts.hour;
    const pulledHours = Object.keys(todayCounts).map(Number);

    const hoursToWrite = mode === 'full'
      ? Array.from({ length: 24 }, (_, i) => i)
      : pulledHours.filter(h => coversWholeHour(h) || h === partialHour);

    const hcUp = [];
    const hcCr = [];
    hoursToWrite.forEach(h => {
      const pulled = todayCounts[h] || 0;
      const orderCount = mode === 'full' ? pulled : Math.max(hcStored[h] || 0, pulled);
      const rec = { date: today.dateKey, hour: h, weekday: today.weekday, order_count: orderCount };
      const id = hcIds[h];
      if (id) hcUp.push({ id, ...rec }); else hcCr.push(rec);
    });
    if (hcUp.length) await base44.asServiceRole.entities.HourlyCount.bulkUpdate(hcUp);
    if (hcCr.length) await base44.asServiceRole.entities.HourlyCount.bulkCreate(hcCr);

    // ---- Rebuild the weekday x hour profile (full mode only) ----
    let profileWritten = 0;
    if (mode === 'full') {
      // The profile is one row per weekday x hour (168 in all), read in one bounded page.
      const existingP = await base44.asServiceRole.entities.BusynessProfile.filter({}, '-created_date', 500);
      const pIds = {};
      (existingP || []).forEach(p => { pIds[p.weekday + '-' + p.hour] = p.id; });
      const pUp = [];
      const pCr = [];
      for (let w = 0; w < 7; w++) {
        for (let h = 0; h < 24; h++) {
          const b = profileBuckets[w + '-' + h];
          const dayCount = b ? Object.keys(b.perDay).length : 0;
          const avg = b && dayCount ? +(b.total / dayCount).toFixed(2) : 0;
          const dayCounts = b ? Object.values(b.perDay) : [];
          const max = dayCounts.length ? Math.max(0, ...dayCounts) : 0;
          const rec = { weekday: w, hour: h, avg_order_count: avg, max_order_count: max, sample_count: dayCount };
          const id = pIds[w + '-' + h];
          if (id) pUp.push({ id, ...rec }); else pCr.push(rec);
        }
      }
      if (pUp.length) await base44.asServiceRole.entities.BusynessProfile.bulkUpdate(pUp);
      if (pCr.length) await base44.asServiceRole.entities.BusynessProfile.bulkCreate(pCr);
      profileWritten = pUp.length + pCr.length;
    }

    // ---- One BusyPulse row per Square order (the live level's only input) ----
    // Only orders inside the 8-hour window are kept, so a 90-day full pull never
    // writes rows that the prune would remove a moment later.
    const pulseCutoffMs = nowMs - PULSE_KEEP_HOURS * 3600000;
    const existingPulses = await base44.asServiceRole.entities.BusyPulse.filter({}, '-order_at', 2000);
    const knownIds = new Set((existingPulses || []).map(p => p.sq_order_id));
    const newPulses = [];
    const queued = new Set();
    for (const p of pulses) {
      const at = Date.parse(p.order_at || '');
      if (!p.sq_order_id || !Number.isFinite(at) || at < pulseCutoffMs) continue;
      if (knownIds.has(p.sq_order_id) || queued.has(p.sq_order_id)) continue;
      queued.add(p.sq_order_id);
      newPulses.push(p);
    }
    if (newPulses.length) await base44.asServiceRole.entities.BusyPulse.bulkCreate(newPulses);

    const stalePulses = (existingPulses || []).filter(p => {
      const at = Date.parse(p.order_at || '');
      return !Number.isFinite(at) || at < pulseCutoffMs;
    });
    if (stalePulses.length) {
      await base44.asServiceRole.entities.BusyPulse.deleteMany({
        id: { $in: stalePulses.map(p => p.id) },
      } as any);
    }

    return Response.json({
      success: true,
      mode,
      ordersPulled,
      todayHoursWritten: hoursToWrite.length,
      profileWritten,
      pulsesWritten: newPulses.length,
      pulsesPruned: stalePulses.length,
    });
  } catch (error) {
    console.error('syncSquareBusyness error:', error);
    return Response.json({ error: error.message }, { status: 500 });
  }
}