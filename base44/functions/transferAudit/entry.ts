// Issue #384: one log line per counter-transfer attempt on the Live (SIP) phone
// pipeline, written to this function's own log so a transfer that failed at the
// line can be traced back to the exact call that asked for it. The session driver
// fires this and never waits on it: nothing is written to an entity, no secret is
// read, and nothing here can change what the caller hears.
export default async function (req) {
  try {
    const body = await req.json().catch(() => ({}));
    const { caller, target, result, status, session_id } = body || {};
    console.log(`Transfer attempt caller=${caller ?? 'none'} target=${target ?? 'none'} result=${result ?? 'none'} status=${status ?? 'none'} session=${session_id ?? 'none'}`);
    return Response.json({ ok: true });
  } catch (error) {
    console.error('transferAudit error:', error.message);
    return Response.json({ ok: true });
  }
}