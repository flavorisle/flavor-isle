import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { MapPin, Phone, Clock, Mail, CheckCircle, Navigation, AlertCircle } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import CartDrawer from '@/components/CartDrawer';
import AdBannerStrip from '@/components/AdBannerStrip';
import NearbyAreas from '@/components/NearbyAreas';
import GoogleReviewsCard from '@/components/GoogleReviewsCard';
import ParkingGuide from '@/components/ParkingGuide';
import Seo from '@/components/Seo';
import useBusinessHours from '@/hooks/useBusinessHours';
import { hoursSummary, DAY_KEYS, DAY_LABELS, dayHoursLabel } from '@/lib/businessHours';
import { fbqLead } from '@/lib/metaPixel';

export default function Contact() {
  const businessHours = useBusinessHours();
  const todayIndex = (new Date().getDay() + 6) % 7; // Monday = 0
  const HOURS = DAY_KEYS.map((k) => ({ day: DAY_LABELS[k], hours: dayHoursLabel(businessHours[k]) }));
  const [form, setForm] = useState({ name: '', email: '', message: '' });
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name || !form.email || !form.message) return;
    setLoading(true);
    setError('');
    try {
      const res = await base44.functions.invoke('sendContactMessage', {
        name: form.name,
        email: form.email,
        message: form.message,
      });
      if (res?.data?.ok || res?.ok) {
        setSent(true);
        // The message actually reached the store — that is the Lead.
        fbqLead('Contact form', 'enquiry');
      } else {
        setError(res?.data?.error || res?.error || 'Something went wrong. Please try again.');
      }
    } catch (err) {
      // Genuine retryable error — form text is preserved so the customer can retry.
      setError(err?.data?.error || err?.message || "We couldn't send your message. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen" style={{ backgroundColor: 'var(--vanilla-malt)' }}>
      <Seo
        title="Flavor Isle — Directions, Hours & Phone | Smiths Grove, KY"
        description="Find Flavor Isle at 103 N Main St, Smiths Grove, KY 42171, 0.7 miles off I-65 Exit 38. Call (270) 563-4618, get directions or send a message."
      />
      <Navbar />
      <CartDrawer />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-16">
        <p className="text-patina-mint text-sm font-heading uppercase tracking-widest mb-2">Find Us & Get in Touch</p>
        <h1 className="font-heading text-5xl text-obsidian-roast mb-10">Contact & Location</h1>

        <div className="mb-8">
          <AdBannerStrip placement="contact" compact />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-5 gap-8 mb-12">
          {/* Map */}
          <div className="lg:col-span-3 rounded-3xl overflow-hidden shadow-float bg-white min-h-[320px]">
            <iframe
              title="Flavor Isle location map"
              src="https://www.google.com/maps?q=103+N+Main+St,+Smiths+Grove,+KY+42171&output=embed"
              className="w-full h-full min-h-[320px] lg:min-h-[460px] border-0"
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              allowFullScreen
            />
          </div>

          {/* Contact + Hours */}
          <div className="lg:col-span-2 space-y-6">
            <div className="card-diner p-8 space-y-6">
              {[
                { icon: MapPin, label: 'Address', value: '103 N Main St, Smiths Grove, Kentucky 42171', href: 'https://maps.google.com/?q=103+N+Main+St+Smiths+Grove+KY+42171' },
                { icon: Phone, label: 'Phone', value: '(270) 563-4618', href: 'tel:+12705634618' },
                { icon: Mail, label: 'Email', value: 'hello@flavor-isle.com', href: 'mailto:hello@flavor-isle.com' },
                { icon: Clock, label: 'Today', value: hoursSummary(businessHours), href: null },
              ].map((info) => (
                <div key={info.label} className="flex items-start gap-4">
                  <div className="w-12 h-12 bg-midnight-cherry/10 rounded-2xl flex items-center justify-center flex-shrink-0">
                    <info.icon size={20} className="text-midnight-cherry" />
                  </div>
                  <div>
                    <p className="font-heading text-sm text-obsidian-roast mb-0.5">{info.label}</p>
                    {info.href ? (
                      <a href={info.href} target={info.href.startsWith('http') ? '_blank' : undefined} rel="noopener noreferrer" className="text-muted-foreground text-sm hover:text-midnight-cherry transition-colors">{info.value}</a>
                    ) : (
                      <p className="text-muted-foreground text-sm">{info.value}</p>
                    )}
                  </div>
                </div>
              ))}
              <a
                href="https://maps.google.com/?q=103+N+Main+St+Smiths+Grove+KY+42171"
                target="_blank"
                rel="noopener noreferrer"
                className="btn-cherry chrome-hover w-full py-3.5 text-sm font-heading flex items-center justify-center gap-2"
              >
                <Navigation size={16} /> Get Directions
              </a>
              <Link
                to="/smiths-grove"
                className="block text-center text-sm font-heading text-midnight-cherry hover:text-patina-mint transition-colors"
              >
                Flavor Isle in Smiths Grove
              </Link>
            </div>

            <div className="card-diner p-8">
              <div className="flex items-center gap-3 mb-5">
                <div className="w-12 h-12 bg-patina-mint/10 rounded-2xl flex items-center justify-center">
                  <Clock size={20} className="text-patina-mint" />
                </div>
                <h2 className="font-heading text-xl text-obsidian-roast">Business Hours</h2>
              </div>
              <div className="divide-y divide-border">
                {HOURS.map((h, i) => (
                  <div key={h.day} className={`flex items-center justify-between py-2.5 text-sm ${i === todayIndex ? 'font-semibold text-midnight-cherry' : 'text-muted-foreground'}`}>
                    <span className="font-body">{h.day}{i === todayIndex && <span className="ml-2 text-xs bg-midnight-cherry/10 px-2 py-0.5 rounded-full">Today</span>}</span>
                    <span>{h.hours}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        <ParkingGuide />

        {/* Google reviews */}
        <div className="max-w-3xl mx-auto mb-12">
          <GoogleReviewsCard />
        </div>

        {/* Nearby areas / I-65 wayfinding */}
        <div className="mb-12">
          <NearbyAreas />
        </div>

        {/* Contact form */}
        <div className="max-w-xl mx-auto card-diner p-8">
          {sent ? (
            <div className="flex flex-col items-center justify-center py-10 text-center">
              <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <CheckCircle size={32} className="text-green-600" />
              </div>
              <h3 className="font-heading text-xl text-obsidian-roast mb-2">Message Received</h3>
              <p className="text-muted-foreground text-sm">Thanks for reaching out — we've recorded your message and will reply as soon as we can.</p>
            </div>
          ) : (
            <>
              <h2 className="font-heading text-xl text-obsidian-roast mb-6">Send a Message</h2>
              {error && (
                <div className="flex items-start gap-2 bg-destructive/10 text-destructive rounded-2xl p-3 text-sm mb-4">
                  <AlertCircle size={16} className="flex-shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1.5 block">Name</label>
                  <input
                    type="text"
                    value={form.name}
                    onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                    placeholder="Your name"
                    required
                    className="w-full px-4 py-3 bg-muted border border-border rounded-2xl text-sm focus:outline-none focus:ring-2 focus:ring-midnight-cherry/30 focus:border-midnight-cherry"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1.5 block">Email</label>
                  <input
                    type="email"
                    value={form.email}
                    onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
                    placeholder="you@example.com"
                    required
                    className="w-full px-4 py-3 bg-muted border border-border rounded-2xl text-sm focus:outline-none focus:ring-2 focus:ring-midnight-cherry/30 focus:border-midnight-cherry"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1.5 block">Message</label>
                  <textarea
                    value={form.message}
                    onChange={(e) => setForm((p) => ({ ...p, message: e.target.value }))}
                    placeholder="How can we help?"
                    rows={5}
                    required
                    className="w-full px-4 py-3 bg-muted border border-border rounded-2xl text-sm focus:outline-none focus:ring-2 focus:ring-midnight-cherry/30 focus:border-midnight-cherry resize-none"
                  />
                </div>
                <button
                  type="submit"
                  disabled={loading}
                  className="btn-cherry chrome-hover w-full py-4 text-sm font-heading flex items-center justify-center gap-2 disabled:opacity-60"
                >
                  {loading ? <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" /> : 'Send Message'}
                </button>
              </form>
            </>
          )}
        </div>
      </div>

      <Footer />
    </div>
  );
}