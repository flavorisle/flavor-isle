import React from 'react';
import { useLocation } from 'react-router-dom';
import BackButton from '@/components/BackButton';

// Floating mobile back control, shown only on nested (non-home) routes
// under the md breakpoint as a native-style back affordance.
// Root tab screens — no back button there (the bottom tab bar is the nav affordance).
const PRIMARY = ['/', '/menu', '/merch', '/account'];
// Full-screen flows that have their own back affordance and a sticky CTA —
// the floating back button would overlap the fixed bottom action bar here.
const HIDDEN_PATHS = ['/checkout', '/order-confirmation'];

export default function MobileHeader() {
  const location = useLocation();

  if (PRIMARY.includes(location.pathname)) return null;
  if (HIDDEN_PATHS.includes(location.pathname)) return null;
  if (window.matchMedia('(min-width: 768px)').matches) return null;

  return <BackButton />;
}