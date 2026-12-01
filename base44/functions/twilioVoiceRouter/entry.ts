import { secrets } from 'base44:runtime';
import { createClientFromRequest } from 'npm:@base44/sdk@0.8.52';
import { fastGreetingResponse } from '../../shared/smashieFastGreeting.ts';
import { isSilentPassThrough, passThroughResponse } from '../../shared/counterPassThrough.ts';
import { validTwilioSignature } from '../../shared/twilioSmsSignature.ts';
import { relayKeyValue } from '../../shared/internalRelay.ts';

export default async function(req) {
  try {
    const incomingUrl = new URL(req.url);
    const appId = secrets.get('BASE44_APP_ID');
    const upstreamUrl = new URL(`https://base44.app/api/apps/${appId}/functions/twilioVoiceWebhook`);
    incomingUrl.searchParams.forEach((value, key) => upstreamUrl.searchParams.set(key, value));

    const body = await req.text();
    const params = req.headers.get('content-type')?.includes('application/json')
      ? new URLSearchParams(JSON.parse(body || '{}'))
      : new URLSearchParams(body);
    // This is Twilio's public entry point, so the signature check belongs here:
    // the forwarded request carries no signature of its own.
    if (!await validTwilioSignature(req, params, 'twilioVoiceRouter')) {
      console.warn('twilioVoiceRouter: rejected unsigned request');
      return new Response('Invalid signature', { status: 403 });
    }

    // A counter pass-through caller must hear nothing from Smashie, so the list
    // is checked before the fixed hello plays. Only the first request of a fresh
    // call qualifies; callbacks, transfers and speech turns are untouched.
    const firstRequest = !incomingUrl.searchParams.get('callback') && !incomingUrl.searchParams.get('transfer')
      && !incomingUrl.searchParams.get('greetingStarted') && !params.get('callback')
      && !params.get('transfer') && !params.get('greetingStarted') && !params.get('SpeechResult');
    if (firstRequest && await isSilentPassThrough(createClientFromRequest(req), params.get('From') || '')) {
      console.log('Counter pass-through: ringing the counter with no Smashie greeting.');
      return passThroughResponse();
    }

    const greeting = fastGreetingResponse(incomingUrl, params);
    if (greeting) return greeting;
    // Mark the forward as coming from our own verified router.
    if (relayKeyValue()) upstreamUrl.searchParams.set('key', relayKeyValue());
    const upstream = await fetch(upstreamUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body,
    });

    const twiml = await upstream.text();
    const internalCallback = `https://base44-dispatcher-production.base44.workers.dev/api/apps/${appId}/functions/twilioVoiceWebhook`;
    const publicCallback = 'https://flavor-isle.com/functions/twilioVoiceRouter';
    const routedTwiml = twiml.replaceAll(internalCallback, publicCallback);

    return new Response(routedTwiml, {
      status: upstream.status,
      headers: { 'Content-Type': 'text/xml; charset=utf-8' },
    });
  } catch (error) {
    console.error('twilioVoiceRouter error:', error.message);
    return new Response('<?xml version="1.0" encoding="UTF-8"?><Response><Say>We are having trouble connecting your call. Please try again shortly.</Say><Hangup/></Response>', {
      status: 200,
      headers: { 'Content-Type': 'text/xml; charset=utf-8' },
    });
  }
}