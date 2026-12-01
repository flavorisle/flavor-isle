import React from 'react';

const CHANNELS = [
  ['text_orders_enabled', 'Text orders', 'Let Smashie take orders by SMS text.', true],
  ['chat_orders_enabled', 'Chat orders', 'Let Smashie take orders in website chat.', true],
  ['phone_orders_enabled', 'Phone orders', 'Let Smashie take orders during phone calls. Off does not stop calls, questions, messages, or transfers.', false],
];

export default function SmashieOrderChannels({ settings, onChange }) {
  return (
    <section className="card-diner p-5 space-y-2" aria-labelledby="smashie-order-channels">
      <h3 id="smashie-order-channels" className="font-heading text-foreground">Order-taking channels</h3>
      <p className="text-sm text-muted-foreground">Each switch controls only that channel. Save Settings to apply changes. Store hours and the All ordering switch still apply.</p>
      {CHANNELS.map(([field, label, description, fallback]) => {
        const checked = settings[field] ?? fallback;
        return (
          <div key={field} className="flex items-center justify-between gap-4 border-t border-border py-3">
            <div className="min-w-0">
              <p id={`${field}-label`} className="font-heading text-foreground">{label}: {checked ? 'On' : 'Off'}</p>
              <p id={`${field}-description`} className="text-sm text-muted-foreground">{description}</p>
            </div>
            <button type="button" role="switch" aria-checked={checked} aria-labelledby={`${field}-label`} aria-describedby={`${field}-description`}
              onClick={() => onChange(field, !checked)}
              className={`min-w-14 min-h-11 rounded-full border border-border px-1 flex items-center shrink-0 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 ${checked ? 'bg-primary justify-end' : 'bg-muted justify-start'}`}>
              <span aria-hidden="true" className="w-7 h-7 rounded-full bg-primary-foreground shadow" />
            </button>
          </div>
        );
      })}
    </section>
  );
}