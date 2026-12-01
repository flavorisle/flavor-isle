import React, { useState, useEffect, useMemo } from 'react';
import usePullToRefresh from '@/hooks/usePullToRefresh';
import PullRefreshIndicator from '@/components/PullRefreshIndicator';
import {
  ShoppingBag, RefreshCw, Phone, Globe, Store, ChefHat, Check, XCircle,
  MapPin, Clock, Search, ChevronDown, ChevronUp, Receipt, Shirt, Printer, Mail, MessageSquare, RotateCcw, Banknote
} from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { formatChicagoDateTime } from '@/lib/chicagoTime';
import Navbar from '@/components/Navbar';
import AdminNav from '@/components/admin/AdminNav';
import OccupancyTracker from '@/components/OccupancyTracker';
import PhoneOrderSetup from '@/components/admin/PhoneOrderSetup';
import MerchOrdersList from '@/components/admin/MerchOrdersList';
import BagTicketPrintModal from '@/components/admin/BagTicketPrintModal';
import CancelOrderDialog from '@/components/admin/CancelOrderDialog';
import RefundItemDialog from '@/components/admin/RefundItemDialog';
import PhonePaymentActions from '@/components/admin/PhonePaymentActions';
import { getOrderSource } from '@/lib/orderSource';

const STATUS_COLORS = {
  pending: 'bg-yellow-100 text-yellow-700 border-yellow-200',
  confirmed: 'bg-blue-100 text-blue-700 border-blue-200',
  preparing: 'bg-orange-100 text-orange-700 border-orange-200',
  ready: 'bg-green-100 text-green-700 border-green-200',
  delivered: 'bg-teal-100 text-teal-700 border-teal-200',
  completed: 'bg-gray-100 text-gray-600 border-gray-200',
  cancelled: 'bg-red-100 text-red-600 border-red-200',
};

const PAYMENT_COLORS = {
  pending: 'bg-amber-50 text-amber-700 border-amber-200',
  paid: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  failed: 'bg-red-50 text-red-600 border-red-200',
  refunded: 'bg-purple-50 text-purple-700 border-purple-200',
};

const NEXT_STATUS = {
  pending: 'confirmed',
  confirmed: 'preparing',
  preparing: 'ready',
  ready: 'completed',
};

const ACTIVE_STATUSES = ['pending', 'confirmed', 'preparing', 'ready'];

const SOURCES = [
  { key: 'all', label: 'All Sources', Icon: ShoppingBag },
  { key: 'pos', label: 'In-Person (POS)', Icon: Store },
  { key: 'online', label: 'Online', Icon: Globe },
  { key: 'phone', label: 'Phone', Icon: Phone },
];

const SOURCE_BADGE = {
  pos: { label: 'In-Person', class: 'bg-blue-100 text-blue-700 border-blue-200' },
  online: { label: 'Online', class: 'bg-purple-100 text-purple-700 border-purple-200' },
  phone: { label: 'Phone', class: 'bg-amber-100 text-amber-700 border-amber-200' },
};

function StatCard({ label, value, Icon, tone }) {
  const toneClass = {
    cherry: 'text-midnight-cherry',
    mint: 'text-patina-mint',
    amber: 'text-amber-600',
    gray: 'text-gray-500',
  }[tone] || 'text-obsidian-roast';
  return (
    <div className="card-diner p-4">
      <div className="flex items-center justify-between mb-1">
        <p className="text-xs font-heading uppercase tracking-wider text-muted-foreground">{label}</p>
        <Icon size={16} className={toneClass} />
      </div>
      <p className={`font-heading text-2xl ${toneClass}`}>{value}</p>
    </div>
  );
}

function OrderCard({ order, onAdvance, onRequestCancel, onComplete, onRequestRefund, onPrintBagTicket }) {
  const [expanded, setExpanded] = useState(false);
  const source = getOrderSource(order);
  const badge = SOURCE_BADGE[source];
  const items = order.items || [];
  const canAdvance = !!NEXT_STATUS[order.status];
  const isActive = ACTIVE_STATUSES.includes(order.status);
  // A ready order's step button already reads "Mark as Completed", so it must
  // not get a second one.
  const canComplete = isActive && order.status !== 'ready';
  const isOnline = source === 'online';
  // Anything that was actually paid can give a single item back, without the
  // ticket being cancelled. Unpaid and cancelled orders have nothing to return.
  const canRefund = order.payment_status === 'paid' && order.status !== 'cancelled';

  return (
    <div className="card-diner overflow-hidden">
      <button
        onClick={() => setExpanded(e => !e)}
        className="w-full text-left p-5 flex items-start justify-between gap-4"
      >
        <div className="flex-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2 mb-2">
            {order.order_number && <p className="font-heading text-obsidian-roast">#{order.order_number}</p>}
            <span className={`text-xs px-2 py-0.5 rounded-full font-semibold border ${STATUS_COLORS[order.status] || 'bg-gray-100 text-gray-600 border-gray-200'}`}>
              {order.status?.charAt(0).toUpperCase() + order.status?.slice(1)}
            </span>
            <span className={`text-xs px-2 py-0.5 rounded-full font-semibold border ${badge.class}`}>
              {badge.label}
            </span>
            <span className="text-xs px-2 py-0.5 rounded-full bg-muted text-muted-foreground border border-border font-semibold capitalize">
              {order.order_type?.replace('_', '-')}
            </span>
          </div>
          <p className="text-sm font-semibold text-obsidian-roast">{order.customer_name}</p>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-muted-foreground mt-1">
            <span className="flex items-center gap-1"><Clock size={11} /> {formatChicagoDateTime(order.created_date)}</span>
            {order.customer_phone && <span className="flex items-center gap-1"><Phone size={11} /> {order.customer_phone}</span>}
            {order.delivery_address && <span className="flex items-center gap-1"><MapPin size={11} /> {order.delivery_address}</span>}
          </div>
          {!expanded && (
            <p className="text-xs text-muted-foreground mt-1.5">
              {items.length} item{items.length !== 1 ? 's' : ''} · {items.slice(0, 2).map(i => i.name).join(', ')}{items.length > 2 ? '…' : ''}
            </p>
          )}
        </div>
        <div className="flex flex-col items-end gap-1 shrink-0">
          <p className="font-heading text-midnight-cherry text-xl">${order.total?.toFixed(2)}</p>
          <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-semibold border ${PAYMENT_COLORS[order.payment_status] || PAYMENT_COLORS.pending}`}>
            {order.payment_status}
          </span>
          {expanded ? <ChevronUp size={16} className="text-muted-foreground" /> : <ChevronDown size={16} className="text-muted-foreground" />}
        </div>
      </button>

      {/* Refund and cancel sit outside the expand toggle so both are one tap away.
          Refund gives one line back and leaves the ticket alone; cancel runs the
          full cancel: Square, whole refund, customer notice. */}
      {(isActive || canRefund) && (
        <div className="px-5 pb-4 flex flex-wrap justify-end gap-2">
          {canRefund && (
            <button
              onClick={() => onRequestRefund(order)}
              className="inline-flex items-center justify-center gap-1.5 min-h-11 px-4 rounded-full border-2 border-patina-mint/40 text-patina-mint font-heading text-sm hover:bg-patina-mint hover:text-white transition-colors"
            >
              <RotateCcw size={15} /> Refund item
            </button>
          )}
          {canComplete && (
            <button
              onClick={() => onComplete(order)}
              className="inline-flex items-center justify-center gap-1.5 min-h-11 px-4 rounded-full border-2 border-patina-mint/40 text-patina-mint font-heading text-sm hover:bg-patina-mint hover:text-white transition-colors"
            >
              <Check size={15} /> Mark as Completed
            </button>
          )}
          {isActive && (
            <button
              onClick={() => onRequestCancel(order)}
              className="inline-flex items-center justify-center gap-1.5 min-h-11 px-4 rounded-full border-2 border-destructive/40 text-destructive font-heading text-sm hover:bg-destructive hover:text-white transition-colors"
            >
              <XCircle size={15} /> Cancel order
            </button>
          )}
        </div>
      )}

      {/* What happened at the register: money refunded there, and the notice we
          sent about it. Nothing else in the app shows either one. */}
      {(order.square_refund_amount > 0 || order.cancellation_email_sent_at || order.cancellation_sms_sent_at) && (
        <div className="px-5 pb-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-body">
          {order.square_refund_amount > 0 && (
            <span className="inline-flex items-center gap-1 text-purple-700">
              <RotateCcw size={12} /> Refunded in Square ${Number(order.square_refund_amount).toFixed(2)}
            </span>
          )}
          {order.cancellation_email_sent_at && (
            <span className="inline-flex items-center gap-1 text-green-700">
              <Mail size={12} /> Cancellation email sent {formatChicagoDateTime(order.cancellation_email_sent_at)}
            </span>
          )}
          {order.cancellation_sms_sent_at && (
            <span className="inline-flex items-center gap-1 text-green-700">
              <MessageSquare size={12} /> Cancellation text sent {formatChicagoDateTime(order.cancellation_sms_sent_at)}
            </span>
          )}
        </div>
      )}

      {/* Item refunds (issue #116, Part F): what went back for a single item
          without cancelling the ticket, and whether the crew still owes cash. */}
      {((order.item_refunds || []).length > 0 || order.cash_back_needed) && (
        <div className="px-5 pb-4">
          <p className="text-[10px] font-heading uppercase tracking-wider text-muted-foreground mb-1">Item refunds</p>
          <div className="space-y-0.5">
            {(order.item_refunds || []).map((refund, i) => (
              <div key={`${refund.refund_id || 'refund'}-${i}`} className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs font-body text-obsidian-roast">
                <span className="font-semibold">
                  {refund.quantity > 1 ? `${refund.quantity}× ` : ''}{refund.item_name}
                </span>
                <span className="text-midnight-cherry font-semibold">${Number(refund.amount || 0).toFixed(2)}</span>
                <span className="capitalize text-muted-foreground">
                  {refund.method || 'card'}{refund.processor ? ` · ${refund.processor}` : ''}
                </span>
                {refund.refunded_at && (
                  <span className="text-muted-foreground">{formatChicagoDateTime(refund.refunded_at)}</span>
                )}
              </div>
            ))}
          </div>
          {order.cash_back_needed && (
            <span className="inline-flex items-center gap-1 mt-1.5 text-xs font-semibold text-red-700 bg-red-50 border border-red-200 rounded-full px-2 py-0.5">
              <Banknote size={12} /> Cash back needed
            </span>
          )}
        </div>
      )}

      {expanded && (
        <div className="px-5 pb-5 border-t border-border pt-3">
          {order.special_instructions && (
            <p className="text-xs italic text-patina-mint mb-3">"{order.special_instructions}"</p>
          )}
          {order.heard_about_us && (
            <p className="text-xs text-obsidian-roast mb-3">Found us: {order.heard_about_us}</p>
          )}
          <div className="space-y-1 mb-3">
            {items.length === 0 ? (
              <p className="text-sm text-muted-foreground">No items recorded.</p>
            ) : items.map((item, i) => (
              <div key={i} className="flex justify-between text-sm">
                <div className="text-obsidian-roast">
                  <span className="font-semibold">{item.quantity || 1}×</span> {item.name}
                  {item.modifiers && item.modifiers.length > 0 && (
                    <span className="text-muted-foreground"> — {item.modifiers.map(m => m.name || m).join(', ')}</span>
                  )}
                </div>
                <span className="text-muted-foreground">${((item.price || 0) * (item.quantity || 1)).toFixed(2)}</span>
              </div>
            ))}
          </div>

          <div className="flex justify-between text-xs text-muted-foreground border-t border-border pt-2 mb-3">
            <span>Subtotal</span><span>${order.subtotal?.toFixed(2) ?? '—'}</span>
          </div>
          {order.delivery_fee > 0 && (
            <div className="flex justify-between text-xs text-muted-foreground mb-1">
              <span>Delivery</span><span>${order.delivery_fee?.toFixed(2)}</span>
            </div>
          )}
          {order.tip > 0 && (
            <div className="flex justify-between text-xs text-muted-foreground mb-1">
              <span>Tip</span><span>${order.tip?.toFixed(2)}</span>
            </div>
          )}
          {order.discount > 0 && (
            <div className="flex justify-between text-xs text-muted-foreground mb-1">
              <span>Discount</span><span>-${order.discount?.toFixed(2)}</span>
            </div>
          )}

          {(isOnline || order.pay_cash_on_pickup) && (
            <button
              onClick={() => onPrintBagTicket(order)}
              className="mt-3 w-full flex items-center justify-center gap-2 py-2.5 text-sm font-heading rounded-full border-2 border-patina-mint text-patina-mint hover:bg-patina-mint hover:text-white transition-colors"
            >
              <Printer size={16} /> Print Bag Ticket
            </button>
          )}

          <PhonePaymentActions order={order} />

          {isActive && canAdvance && (
            <button
              onClick={() => onAdvance(order)}
              className="mt-4 w-full btn-cherry py-2.5 text-sm font-heading flex items-center justify-center gap-2"
            >
              <ChefHat size={16} />
              Mark as {NEXT_STATUS[order.status]?.charAt(0).toUpperCase() + NEXT_STATUS[order.status]?.slice(1)}
            </button>
          )}
        </div>
      )}
    </div>
  );
}

export default function AdminOrders() {
  const [tab, setTab] = useState('food'); // 'food' | 'merch'
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('active');
  const [sourceFilter, setSourceFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [bagTicketOrder, setBagTicketOrder] = useState(null);
  const [cancelTarget, setCancelTarget] = useState(null);
  const [refundTarget, setRefundTarget] = useState(null);

  const load = async () => {
    setLoading(true);
    try {
      const all = await base44.entities.Order.list('-created_date', 200);
      setOrders(all || []);
    } catch (e) {
      console.error('AdminOrders load error', e);
    } finally {
      setLoading(false);
    }
  };

  const { pull, refreshing } = usePullToRefresh(load);

  useEffect(() => {
    load();
    const unsub = base44.entities.Order.subscribe(() => load());
    return unsub;
  }, []);

  const advance = async (order) => {
    const next = NEXT_STATUS[order.status];
    if (!next) return;
    await base44.entities.Order.update(order.id, { status: next });
    setOrders(prev => prev.map(o => o.id === order.id ? { ...o, status: next } : o));
  };

  const complete = async (order) => {
    await base44.entities.Order.update(order.id, { status: 'completed' });
    setOrders(prev => prev.map(o => o.id === order.id ? { ...o, status: 'completed' } : o));
  };

  const stats = useMemo(() => {
    const active = orders.filter(o => ACTIVE_STATUSES.includes(o.status));
    const bySource = (src) => active.filter(o => getOrderSource(o) === src);
    const revenue = active.reduce((sum, o) => sum + (o.total || 0), 0);
    return {
      totalActive: active.length,
      pos: bySource('pos').length,
      online: bySource('online').length,
      phone: bySource('phone').length,
      revenue,
    };
  }, [orders]);

  const filtered = useMemo(() => {
    let list = statusFilter === 'active'
      ? orders.filter(o => ACTIVE_STATUSES.includes(o.status))
      : orders.filter(o => !ACTIVE_STATUSES.includes(o.status));

    if (sourceFilter !== 'all') list = list.filter(o => getOrderSource(o) === sourceFilter);
    if (typeFilter !== 'all') list = list.filter(o => o.order_type === typeFilter);

    if (search.trim()) {
      const q = search.trim().toLowerCase();
      list = list.filter(o =>
        (o.customer_name || '').toLowerCase().includes(q) ||
        (o.customer_email || '').toLowerCase().includes(q) ||
        (o.customer_phone || '').toLowerCase().includes(q) ||
        (o.order_number || '').toLowerCase().includes(q)
      );
    }
    return list;
  }, [orders, statusFilter, sourceFilter, typeFilter, search]);

  // Dine-in busyness indicator (from the old Phone Orders page)
  const dineInActive = orders.filter(o => o.order_type === 'dine_in' && ACTIVE_STATUSES.includes(o.status));
  const busynessLevel = dineInActive.length > 10 ? 'Packed' : dineInActive.length > 5 ? 'Busy' : dineInActive.length > 0 ? 'Moderate' : 'Quiet';

  return (
    <div className="min-h-screen" style={{ backgroundColor: 'var(--vanilla-malt)' }}>
      <PullRefreshIndicator pull={pull} refreshing={refreshing} />
      <Navbar />
      <AdminNav />

      {/* Hero */}
      <div className="bg-obsidian-roast py-10 px-4 sm:px-6">
        <div className="max-w-5xl mx-auto flex items-center justify-between">
          <div>
            <p className="text-patina-mint text-sm font-heading uppercase tracking-widest mb-1">Admin</p>
            <h1 className="font-heading text-3xl text-white">Orders</h1>
            <p className="text-gray-300 mt-1 text-sm">Food, phone, POS & merch — all in one place</p>
          </div>
          {tab === 'food' && (
            <button onClick={load} className="flex items-center gap-2 btn-mint chrome-hover px-5 py-2.5 text-sm font-heading">
              <RefreshCw size={14} /> Refresh
            </button>
          )}
        </div>
      </div>

      {/* Tab switcher */}
      <div className="max-w-5xl mx-auto px-4 sm:px-6 pt-6">
        <div className="flex gap-2">
          <button
            onClick={() => setTab('food')}
            className={`flex items-center gap-2 px-5 py-2.5 rounded-full text-sm font-heading transition-all ${
              tab === 'food' ? 'bg-midnight-cherry text-white' : 'bg-white text-muted-foreground border border-border hover:border-midnight-cherry/40'
            }`}
          >
            <Receipt size={15} /> Food Orders
          </button>
          <button
            onClick={() => setTab('merch')}
            className={`flex items-center gap-2 px-5 py-2.5 rounded-full text-sm font-heading transition-all ${
              tab === 'merch' ? 'bg-midnight-cherry text-white' : 'bg-white text-muted-foreground border border-border hover:border-midnight-cherry/40'
            }`}
          >
            <Shirt size={15} /> Merch Orders
          </button>
        </div>
      </div>

      {tab === 'food' ? (
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8">
          {/* Dine-in management widgets (folded in from the old Phone Orders page) */}
          <OccupancyTracker />
          <PhoneOrderSetup />

          {/* Dine-in busyness indicator */}
          <div className="mb-6 mt-6">
            <div className="card-diner p-4 flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1">Restaurant Status</p>
                <p className="font-heading text-lg text-obsidian-roast">
                  {dineInActive.length} Active Dine-In {dineInActive.length === 1 ? 'Order' : 'Orders'}
                </p>
              </div>
              <div className="text-right">
                <span className={`text-sm font-heading px-3 py-1 rounded-full ${
                  dineInActive.length > 10 ? 'bg-red-100 text-red-700' :
                  dineInActive.length > 5 ? 'bg-orange-100 text-orange-700' :
                  dineInActive.length > 0 ? 'bg-yellow-100 text-yellow-700' :
                  'bg-green-100 text-green-700'
                }`}>
                  {busynessLevel}
                </span>
              </div>
            </div>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
            <StatCard label="Active Orders" value={stats.totalActive} Icon={ShoppingBag} tone="cherry" />
            <StatCard label="In-Person (POS)" value={stats.pos} Icon={Store} tone="mint" />
            <StatCard label="Online" value={stats.online} Icon={Globe} tone="mint" />
            <StatCard label="Phone" value={stats.phone} Icon={Phone} tone="amber" />
          </div>

          {/* Source tabs */}
          <div className="flex flex-wrap gap-2 mb-3">
            {SOURCES.map(({ key, label, Icon }) => {
              const count = key === 'all'
                ? orders.filter(o => ACTIVE_STATUSES.includes(o.status)).length
                : orders.filter(o => ACTIVE_STATUSES.includes(o.status) && getOrderSource(o) === key).length;
              return (
                <button
                  key={key}
                  onClick={() => setSourceFilter(key)}
                  className={`flex items-center gap-2 px-4 py-2 rounded-full text-sm font-heading transition-all ${
                    sourceFilter === key
                      ? 'bg-midnight-cherry text-white'
                      : 'bg-white text-muted-foreground border border-border hover:border-midnight-cherry/40'
                  }`}
                >
                  <Icon size={14} /> {label}
                  {count > 0 && <span className="ml-1 bg-white/20 text-xs px-1.5 py-0.5 rounded-full">{count}</span>}
                </button>
              );
            })}
          </div>

          {/* Status + type filters + search */}
          <div className="flex flex-wrap items-center gap-2 mb-6">
            <div className="flex gap-2">
              {[{ key: 'active', label: 'Active' }, { key: 'past', label: 'Past' }].map(f => (
                <button
                  key={f.key}
                  onClick={() => setStatusFilter(f.key)}
                  className={`px-4 py-1.5 rounded-full text-xs font-heading transition-all ${
                    statusFilter === f.key ? 'bg-patina-mint text-white' : 'bg-white text-muted-foreground border border-border hover:border-patina-mint/40'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
            <div className="flex gap-2">
              {[{ key: 'all', label: 'All Types' }, { key: 'pickup', label: 'Pickup' }, { key: 'delivery', label: 'Delivery' }, { key: 'dine_in', label: 'Dine-In' }].map(t => (
                <button
                  key={t.key}
                  onClick={() => setTypeFilter(t.key)}
                  className={`px-3 py-1.5 rounded-full text-xs font-heading transition-all ${
                    typeFilter === t.key ? 'bg-patina-mint text-white' : 'bg-white text-muted-foreground border border-border hover:border-patina-mint/40'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
            <div className="relative flex-1 min-w-[180px]">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <input
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder="Search name, phone, email, #…"
                className="w-full pl-9 pr-3 py-2 rounded-full text-sm bg-white border border-border focus:border-midnight-cherry focus:outline-none"
              />
            </div>
          </div>

          {/* List */}
          {loading ? (
            <div className="flex items-center justify-center py-20">
              <div className="w-8 h-8 border-4 border-gray-200 border-t-midnight-cherry rounded-full animate-spin" style={{ borderTopColor: 'var(--midnight-cherry)' }} />
            </div>
          ) : filtered.length === 0 ? (
            <div className="text-center py-20">
              <Receipt size={48} strokeWidth={1} className="mx-auto mb-4 text-muted-foreground" />
              <p className="font-heading text-lg text-obsidian-roast">No orders match your filters</p>
            </div>
          ) : (
            <div className="space-y-3">
              {filtered.map(order => (
                <OrderCard key={order.id} order={order} onAdvance={advance} onRequestCancel={setCancelTarget} onComplete={complete} onRequestRefund={setRefundTarget} onPrintBagTicket={setBagTicketOrder} />
              ))}
            </div>
          )}
        </div>
      ) : (
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8">
          <MerchOrdersList />
        </div>
      )}

      <BagTicketPrintModal order={bagTicketOrder} onClose={() => setBagTicketOrder(null)} />
      <CancelOrderDialog
        key={cancelTarget?.id || 'none'}
        order={cancelTarget}
        open={!!cancelTarget}
        onClose={() => setCancelTarget(null)}
        onCancelled={() => { setCancelTarget(null); load(); }}
      />
      <RefundItemDialog
        key={`refund-${refundTarget?.id || 'none'}`}
        order={refundTarget}
        open={!!refundTarget}
        onClose={() => setRefundTarget(null)}
        onRefunded={() => { setRefundTarget(null); load(); }}
      />
    </div>
  );
}