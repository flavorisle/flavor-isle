import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { getSmashieSettings } from '../../shared/smashieSettings.ts';
import { smashieOrdersEnabled, smashieOrderingContext } from '../../shared/smashieOrdering.ts';

// Public, read-only channel availability. Never expose the private settings record.
export default async function(req) {
  try {
    const settings = await getSmashieSettings(createClientFromRequest(req));
    return Response.json({
      phone_orders_enabled: smashieOrdersEnabled(settings, 'phone'),
      text_orders_enabled: smashieOrdersEnabled(settings, 'sms'),
      chat_orders_enabled: smashieOrdersEnabled(settings, 'chat'),
      chat_instruction: smashieOrderingContext(settings, 'chat'),
    });
  } catch (error) {
    console.error('Smashie ordering settings unavailable:', error.message);
    return Response.json({ error: 'Ordering settings are unavailable right now.' }, { status: 503 });
  }
}