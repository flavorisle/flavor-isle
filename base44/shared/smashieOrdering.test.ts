import test from 'node:test';
import assert from 'node:assert/strict';
import { smashieOrdersEnabled, smashieOrderingContext, resolveSmashieOrderChannel } from './smashieOrdering.ts';
import { abilityEnabled, phoneIntro } from './smashieAdminContext.ts';

for (const phone of [true, false]) for (const text of [true, false]) for (const chat of [true, false]) {
  test(`independent channel switches: phone ${phone}, text ${text}, chat ${chat}`, () => {
    const settings = { phone_orders_enabled: phone, text_orders_enabled: text, chat_orders_enabled: chat, capabilities: { orders: !phone }, phone_cash_orders_only: true };
    assert.equal(smashieOrdersEnabled(settings, 'phone'), phone);
    assert.equal(smashieOrdersEnabled(settings, 'sms'), text);
    assert.equal(smashieOrdersEnabled(settings, 'chat'), chat);
    assert.equal(abilityEnabled(settings, 'orders'), phone);
  });
}

test('phone is off by default, with text and chat on', () => {
  assert.equal(smashieOrdersEnabled({}, 'phone'), false);
  assert.equal(smashieOrdersEnabled({}, 'sms'), true);
  assert.equal(smashieOrdersEnabled({}, 'chat'), true);
  assert.equal(smashieOrdersEnabled({}, 'unknown'), false);
});

test('cash-only and custom introductions cannot override phone orders off', () => {
  const settings = { phone_orders_enabled: false, phone_cash_orders_only: true, phone_intro: 'I can take your order' };
  assert.doesNotMatch(phoneIntro(settings), /take your.*order|cash|payment link/i);
  assert.match(smashieOrderingContext(settings, 'phone'), /DISABLED/);
  assert.match(smashieOrderingContext(settings, 'sms'), /ENABLED/);
});

function client(sessions, metadata = {}) {
  return { asServiceRole: {
    entities: { SmsConversation: { filter: async () => sessions } },
    agents: { getConversation: async () => ({ metadata }) },
  } };
}

test('the stored phone channel wins even if the model claims chat', async () => {
  const result = await resolveSmashieOrderChannel(client([{ channel: 'voice', phone_number: '+12705550000' }]), { conversation_id: 'voice', order_channel: 'chat' }, false);
  assert.equal(result.channel, 'phone');
});

test('the stored text channel is not confused with another phone call', async () => {
  const result = await resolveSmashieOrderChannel(client([{ channel: 'sms', phone_number: '+12705550000' }]), { conversation_id: 'sms' }, false);
  assert.equal(result.channel, 'sms');
});

test('website chat is verified independently of callback phone history', async () => {
  const result = await resolveSmashieOrderChannel(client([], { name: 'Smashie Chat', channel: 'chat' }), { conversation_id: 'chat' }, false);
  assert.equal(result.channel, 'chat');
});

test('internal phone tools cannot label a phone call as chat', async () => {
  const result = await resolveSmashieOrderChannel(client([]), { order_channel: 'chat', customer_phone: '+12705550000' }, true);
  assert.equal(result.channel, 'phone');
});

test('a claimed channel without a conversation is not evidence', async () => {
  assert.equal(await resolveSmashieOrderChannel(client([]), { order_channel: 'chat' }, false), null);
  assert.equal(await resolveSmashieOrderChannel(client([], { channel: 'chat' }), { conversation_id: 'chat', call_sid: 'fake' }, false), null);
});