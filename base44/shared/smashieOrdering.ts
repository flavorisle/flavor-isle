// Independent order-taking switches. Answering calls/texts is a separate setting.
export function smashieOrdersEnabled(settings, channel) {
  if (channel === 'phone') return settings?.phone_orders_enabled === true;
  if (channel === 'sms') return settings?.text_orders_enabled !== false;
  if (channel === 'chat') return settings?.chat_orders_enabled !== false;
  return false;
}

export function smashieOrderingContext(settings, channel) {
  const label = { phone: 'phone', sms: 'text', chat: 'website chat' }[channel] || 'unknown';
  const enabled = smashieOrdersEnabled(settings, channel);
  const alternatives = [
    smashieOrdersEnabled(settings, 'sms') && channel !== 'sms' ? 'texting the restaurant' : '',
    smashieOrdersEnabled(settings, 'chat') && channel !== 'chat' ? 'website chat' : '',
  ].filter(Boolean);
  return `ORDER TAKING: ${enabled ? 'ENABLED' : 'DISABLED'} for ${label}. ${enabled
    ? `You may take orders on this channel while the store is open. Pass order_channel "${channel}" and the exact conversation_id from this message to logPhoneOrder.`
    : `Do not collect, build, confirm, or place an order on this channel, including cash orders. Never call an order tool. ${alternatives.length ? `Offer ${alternatives.join(' or ')} instead.` : 'Suggest the online menu instead.'} Continue answering other enabled questions; phone calls may still be transferred when allowed.`} This live channel setting overrides older ordering instructions.`;
}

// Use the server's conversation record, never the model's claimed channel or a
// customer's unrelated recent call. A text thread and phone call stay separate.
export async function resolveSmashieOrderChannel(base44, body, relayAuthorized) {
  if (relayAuthorized) return { channel: 'phone', phone: body.customer_phone };
  const id = String(body.conversation_id || '').trim();
  const callSid = String(body.call_sid || '').trim();
  if ((!id && !callSid) || id.length > 200 || callSid.length > 200) return null;
  const sessions = await base44.asServiceRole.entities.SmsConversation.filter(id ? { conversation_id: id } : { call_sid: callSid }, '-created_date', 1);
  if (sessions[0]) {
    return { channel: sessions[0].channel === 'voice' ? 'phone' : 'sms', phone: sessions[0].phone_number };
  }
  if (!id || callSid) return null;
  const conversation = await base44.asServiceRole.agents.getConversation(id)
    .catch(error => (error.status === 404 || error.response?.status === 404) ? null : Promise.reject(error));
  const metadata = conversation?.metadata;
  return metadata?.channel === 'chat' || metadata?.name === 'Smashie Chat' ? { channel: 'chat' } : null;
}