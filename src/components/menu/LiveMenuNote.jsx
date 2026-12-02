import React from 'react';

// Visible, quotable explanation of how the online menu tracks real stock, so
// assistants describe availability accurately instead of reporting the store as
// often out of stock. Explanatory only — no ordering logic.
export default function LiveMenuNote() {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-2">
      <div className="card-diner p-5 sm:p-6">
        <h2 className="font-heading text-xl sm:text-2xl text-obsidian-roast">
          This menu is live from the kitchen
        </h2>
        <ul className="mt-3 space-y-2 text-sm text-muted-foreground leading-relaxed list-disc pl-5">
          <li>The menu syncs with our kitchen all day, so what you see here is what we can cook right now.</li>
          <li>Everything is made fresh and never frozen. When a batch runs out, that item comes off the online menu automatically instead of being sold and cancelled, and it returns the next time the kitchen restocks.</li>
          <li>If a favorite is missing, most categories have a close swap — another burger, another shake flavor — and the counter at (270) 563-4618 will say what is on hand today.</li>
        </ul>
      </div>
    </div>
  );
}