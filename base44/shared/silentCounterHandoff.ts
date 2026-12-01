import { acceptLiveSession, attachLiveSideband, referLiveSession, hangupLiveSession } from './openaiLiveApi.ts';
import { withTimeout } from './withTimeout.ts';

// Same counter SIP domain, but a distinct user selects the direct, unscreened
// route. Normal transfers keep their existing counter user and screening.
export function counterPassThroughSipTarget(target) {
  return String(target || '').replace(/^(sips?:)[^@]+@/i, '$1counter-pass-through@');
}

// An accepted SIP session is not necessarily an active transport yet. Real
// pass-through calls returned 409 when REFER immediately followed accept. Wait
// for session.started on the control socket, then retry only that conflict with
// bounded backoff. This branch never loads Smashie's prompt or starts his hop.
export async function silentCounterHandoff({ sessionId, apiKey, target, model, voice }, dependencies = {}) {
  const accept = dependencies.accept || acceptLiveSession;
  const attach = dependencies.attach || attachLiveSideband;
  const refer = dependencies.refer || referLiveSession;
  const hangup = dependencies.hangup || hangupLiveSession;
  const sleep = dependencies.sleep || ((ms) => new Promise((resolve) => setTimeout(resolve, ms)));
  const attempts = [];
  let sideband;
  let accepted = false;
  let transferred = false;
  try {
    const acceptance = await accept(sessionId, apiKey, {
      type: 'live',
      model,
      instructions: 'This session only connects an incoming call to the counter. Remain completely silent for the entire session, even if the caller speaks. Never greet, introduce yourself, answer questions, or start a conversation.',
      audio: { output: { voice } },
      delegation: { type: 'client' },
    });
    if (!acceptance.ok) return { ...acceptance, attempts };
    accepted = true;

    let markReady;
    const ready = new Promise((resolve) => { markReady = resolve; });
    await withTimeout(async () => {
      sideband = await attach(sessionId, apiKey, {
        onEvent: (event) => { if (event.type === 'session.started') markReady(); },
        onClose: () => {},
      });
      await ready;
    }, 6000, 'counter handoff readiness');

    const delays = [0, 300, 600, 1200, 2000];
    let result;
    for (const delay of delays) {
      if (delay) await sleep(delay);
      result = await refer(sessionId, apiKey, counterPassThroughSipTarget(target));
      attempts.push({ at: new Date().toISOString(), name: 'counter_pass_through', ok: result.ok,
        detail: result.ok ? 'Direct counter handoff accepted.' : `REFER ${result.status}: ${String(result.body || '').slice(0, 400)}` });
      if (result.ok || result.status !== 409) break;
    }
    transferred = result.ok;
    return { ...result, attempts };
  } catch (error) {
    attempts.push({ at: new Date().toISOString(), name: 'counter_pass_through', ok: false, detail: error.message });
    return { ok: false, status: 502, body: error.message, attempts };
  } finally {
    sideband?.close();
    // A failed handoff must not leave a silent session running or fall through
    // into Smashie's greeting. The failure is recorded on the call by the caller.
    if (accepted && !transferred) await hangup(sessionId, apiKey).catch((error) => console.error('Could not end failed counter handoff:', error.message));
  }
}