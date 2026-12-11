import React from 'react';
import { MessageCircle } from 'lucide-react';
import { useAuth } from '@/lib/AuthContext';
import { optimizedImageUrl } from '@/lib/utils';

const SMASHIE_HEAD = optimizedImageUrl('https://media.base44.com/images/public/6a3d84f2fe4ae4efe7f629bf/b05945903_smashiehead.png', 80, 80);

// A blocked checkout is the one place a customer cannot see what to do next, so
// Smashie offers to help right beside the error and quotes the exact thing that
// is missing or was refused. Signed-in customers get the chat handoff (Smashie
// only talks to signed-in accounts); everyone still gets the reminder.
export default function CheckoutSmashieHelp({ reason }) {
  const { isAuthenticated } = useAuth();
  if (!reason) return null;

  const askSmashie = () => {
    window.dispatchEvent(new CustomEvent('flavorisle:open-smashie', {
      detail: { ask: `I'm stuck at checkout. ${reason} What do I need to fix?`, send: true },
    }));
  };

  return (
    <div className="mb-4 flex items-start gap-2.5 rounded-2xl border border-border bg-white p-3">
      <img src={SMASHIE_HEAD} alt="" className="h-8 w-8 flex-shrink-0 rounded-full object-cover" />
      <div className="min-w-0">
        <p className="font-heading text-xs uppercase tracking-wider text-midnight-cherry">Smashie can help</p>
        <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">{reason}</p>
        {isAuthenticated ? (
          <button
            type="button"
            onClick={askSmashie}
            className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-midnight-cherry px-3 py-1.5 font-heading text-xs text-white transition-colors hover:bg-red-800"
          >
            <MessageCircle size={13} /> Walk me through it
          </button>
        ) : (
          <p className="mt-1 text-[11px] text-muted-foreground">Sign in to chat with Smashie for help.</p>
        )}
      </div>
    </div>
  );
}