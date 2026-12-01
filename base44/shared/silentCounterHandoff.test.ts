import assert from 'node:assert/strict';
import { test } from 'node:test';
import { counterPassThroughSipTarget, silentCounterHandoff } from './silentCounterHandoff.ts';

const call = { sessionId: 'live_test', apiKey: 'test', target: 'sip:counter@example.test', model: 'test', voice: 'test' };
function controls(results) {
  const state = { ready: false, closed: false, hungup: 0, refers: [], delays: [] };
  const dependencies = {
    accept: async (_id, _key, session) => { state.session = session; return { ok: true }; },
    attach: async (_id, _key, handlers) => {
      state.ready = true;
      handlers.onEvent({ type: 'session.started' });
      return { close: () => { state.closed = true; } };
    },
    refer: async (_id, _key, target) => { assert.equal(state.ready, true); state.refers.push(target); return results.shift(); },
    hangup: async () => { state.hungup += 1; },
    sleep: async (ms) => { state.delays.push(ms); },
  };
  return { state, dependencies };
}

test('pass-through uses the direct counter route without changing the domain', () => {
  assert.equal(counterPassThroughSipTarget('sip:counter@flavorisle-counter.sip.twilio.com;transport=tls'), 'sip:counter-pass-through@flavorisle-counter.sip.twilio.com;transport=tls');
});

test('waits for the active session and retries 409 instead of starting Smashie', async () => {
  const { state, dependencies } = controls([{ ok: false, status: 409, body: 'not ready' }, { ok: false, status: 409, body: 'not ready' }, { ok: true, status: 200 }]);
  const result = await silentCounterHandoff(call, dependencies);
  assert.equal(result.ok, true);
  assert.equal(result.attempts.length, 3);
  assert.deepEqual(state.delays, [300, 600]);
  assert.deepEqual(state.refers, Array(3).fill('sip:counter-pass-through@example.test'));
  assert.equal(state.session.delegation.type, 'client');
  assert.doesNotMatch(state.session.instructions, /Hey fam|Open the call|What do you need/);
  assert.equal(state.closed, true);
  assert.equal(state.hungup, 0);
});

test('permanent transfer errors are not retried or turned into a Smashie call', async () => {
  const { state, dependencies } = controls([{ ok: false, status: 403, body: 'not allowed' }]);
  const result = await silentCounterHandoff(call, dependencies);
  assert.equal(result.ok, false);
  assert.equal(state.refers.length, 1);
  assert.equal(state.hungup, 1);
  assert.equal(state.closed, true);
});

test('409 retries are bounded and retain the failure reason', async () => {
  const { state, dependencies } = controls(Array.from({ length: 5 }, () => ({ ok: false, status: 409, body: 'still not ready' })));
  const result = await silentCounterHandoff(call, dependencies);
  assert.equal(result.ok, false);
  assert.equal(state.refers.length, 5);
  assert.equal(state.hungup, 1);
  assert.match(result.attempts[4].detail, /409: still not ready/);
});

test('an acceptance failure never attaches or starts a conversation', async () => {
  const { state, dependencies } = controls([]);
  dependencies.accept = async () => ({ ok: false, status: 404, body: 'call ended' });
  const result = await silentCounterHandoff(call, dependencies);
  assert.equal(result.ok, false);
  assert.equal(state.ready, false);
  assert.equal(state.refers.length, 0);
  assert.equal(state.hungup, 0);
});