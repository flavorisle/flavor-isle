import { createClientFromRequest } from 'npm:@base44/sdk@0.8.40';

export default async function(req) {
  try {
    const base44 = createClientFromRequest(req);
    // A request with no usable session makes the platform's own identity lookup
    // throw instead of returning nobody, so treat that as "not signed in" here
    // and answer with the plain refusal below rather than a server error.
    const user = await base44.auth.me().catch(() => null);
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const subs = await base44.asServiceRole.entities.PushSubscription.filter({ user_id: user.id });
    for (const s of subs) {
      await base44.asServiceRole.entities.PushSubscription.delete(s.id);
    }
    return Response.json({ success: true, removed: subs.length });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}