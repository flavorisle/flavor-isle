import { Toaster } from "@/components/ui/toaster"
import { QueryClientProvider } from '@tanstack/react-query'
import { queryClientInstance } from '@/lib/query-client'
import { BrowserRouter as Router, Route, Routes, Navigate, useLocation } from 'react-router-dom';
import { useEffect, useRef, lazy, Suspense } from 'react';
import { isKeepAliveTab } from '@/lib/keepAliveTabs';
import ProtectedRoute from '@/components/ProtectedRoute';
import PageNotFound from './lib/PageNotFound';
import { AuthProvider, useAuth } from '@/lib/AuthContext';
import UserNotRegisteredError from '@/components/UserNotRegisteredError';
import ScrollToTop from './components/ScrollToTop';
import VisitorPageTracker from './components/VisitorPageTracker';
import { CartProvider } from '@/context/CartContext';
import RequiredChoiceSheet from '@/components/RequiredChoiceSheet';
import { ThemeProvider } from 'next-themes';
import BottomTabBar from './components/BottomTabBar';
import ConsentBanner from './components/ConsentBanner';
import MobileHeader from './components/MobileHeader';
import SmashieDock from './components/SmashieDock';
import SmashieHunt from './components/findSmashie/SmashieHunt';
import FindSmashieBanner from './components/findSmashie/FindSmashieBanner';
import HalloweenTheme from '@/components/halloween/HalloweenTheme';

import { motion, AnimatePresence } from 'framer-motion';

// Page imports — keep-alive tabs (Home, Menu, Merch, Account) are eagerly
// imported so they stay mounted across tab switches. All other pages are
// lazy-loaded via React.lazy to shrink the initial bundle. The Suspense
// fallback in AuthenticatedApp matches the app loading screen so the
// lazy chunk download feels seamless.
import Home from './pages/Home';
import Menu from './pages/Menu';
import Merch from './pages/Merch';
import AccountNew from './pages/Account.jsx';

const Checkout = lazy(() => import('./pages/Checkout'));
const OrderConfirmation = lazy(() => import('./pages/OrderConfirmation'));
const OrderAlerts = lazy(() => import('./pages/OrderAlerts'));
const Contact = lazy(() => import('./pages/Contact'));
const AdminDashboard = lazy(() => import('./pages/AdminDashboard'));
const AdminMenu = lazy(() => import('./pages/AdminMenu'));
const AdminPrintMenu = lazy(() => import('./pages/AdminPrintMenu'));
const AdminAds = lazy(() => import('./pages/AdminAds'));
const AdminComboIsle = lazy(() => import('./pages/AdminComboIsle'));
const AdminOrders = lazy(() => import('./pages/AdminOrders'));
const AdminCommunications = lazy(() => import('./pages/AdminCommunications'));
const Milkshakes = lazy(() => import('./pages/Milkshakes'));
const MeetSmashie = lazy(() => import('./pages/MeetSmashie'));
const Faq = lazy(() => import('./pages/Faq'));
const PrivacyPolicy = lazy(() => import('./pages/PrivacyPolicy'));
const TermsOfService = lazy(() => import('./pages/TermsOfService'));
const Login = lazy(() => import('./pages/Login'));
const Register = lazy(() => import('./pages/Register'));
const ForgotPassword = lazy(() => import('./pages/ForgotPassword'));
const ResetPassword = lazy(() => import('./pages/ResetPassword'));
const FacebookAd = lazy(() => import('./pages/FacebookAd'));
const TastyThreadsAd = lazy(() => import('./pages/TastyThreadsAd'));
const Feedback = lazy(() => import('./pages/Feedback'));
const Reviews = lazy(() => import('./pages/Reviews'));
const Combos = lazy(() => import('./pages/Combos'));
const DateNight = lazy(() => import('./pages/DateNight'));
const DateNightForTwo = lazy(() => import('./pages/DateNightForTwo'));
const DateNightForTwoInvite = lazy(() => import('./pages/DateNightForTwoInvite'));
const DateNightInvite = lazy(() => import('./pages/DateNightInvite'));
const DateNightPay = lazy(() => import('./pages/DateNightPay'));
const GroupOrderStart = lazy(() => import('./pages/GroupOrderStart'));
const GroupOrderRoom = lazy(() => import('./pages/GroupOrderRoom'));
const AdminGroupOrders = lazy(() => import('./pages/AdminGroupOrders'));
const DownloadApp = lazy(() => import('./pages/DownloadApp'));
const SMSSignup = lazy(() => import('./pages/SMSSignup'));
const BusynessGuide = lazy(() => import('./pages/BusynessGuide'));
const Connect = lazy(() => import('./pages/Connect'));
const Gallery = lazy(() => import('./pages/Gallery'));
const Staff = lazy(() => import('./pages/Staff'));
const FindSmashie = lazy(() => import('./pages/FindSmashie'));
const SocialReviews = lazy(() => import('./pages/SocialReviews'));
const OrderStatus = lazy(() => import('./pages/OrderStatus'));
const CommunityNews = lazy(() => import('./pages/CommunityNews'));
const Rewards = lazy(() => import('./pages/Rewards'));
const Order = lazy(() => import('./pages/Order'));
const SocialOrder = lazy(() => import('./pages/SocialOrder'));
const ProductDetail = lazy(() => import('./pages/ProductDetail'));
const MerchCheckout = lazy(() => import('./pages/MerchCheckout'));
const MerchConfirmation = lazy(() => import('./pages/MerchConfirmation'));
const PayPhoneOrder = lazy(() => import('./pages/PayPhoneOrder'));
const AdminMerchCategories = lazy(() => import('./pages/AdminMerchCategories'));
const AdminReviews = lazy(() => import('./pages/AdminReviews'));
const AdminStoreSettings = lazy(() => import('./pages/AdminStoreSettings'));
const AdminEmails = lazy(() => import('./pages/AdminEmails'));
const AdminSquareLogs = lazy(() => import('./pages/AdminSquareLogs'));
const AdminCardLogs = lazy(() => import('./pages/AdminCardLogs'));
const AdminVisitors = lazy(() => import('./pages/AdminVisitors'));
const AdminKitchen = lazy(() => import('./pages/AdminKitchen'));
const AdminCustomers = lazy(() => import('./pages/AdminCustomers'));
const AdminEmployeeOfMonth = lazy(() => import('./pages/AdminEmployeeOfMonth'));
const AdminExploreShops = lazy(() => import('./pages/AdminExploreShops'));
const AdminAdPhotos = lazy(() => import('./pages/AdminAdPhotos'));
const AdminModifierPhotos = lazy(() => import('./pages/admin/AdminModifierPhotos'));
const PaySquare = lazy(() => import('./pages/PaySquare'));
const PayCard = lazy(() => import('./pages/PayCard'));
const AdminAnalytics = lazy(() => import('./pages/AdminAnalytics'));
const About = lazy(() => import('./pages/About'));
const I65Exit38 = lazy(() => import('./pages/I65Exit38'));
const ExploreSmithsGrove = lazy(() => import('./pages/ExploreSmithsGrove'));
const SmithsGrove = lazy(() => import('./pages/SmithsGrove'));
const MammothCaveDining = lazy(() => import('./pages/MammothCaveDining'));
const CorvetteCarClubs = lazy(() => import('./pages/CorvetteCarClubs'));
const NewsletterSignup = lazy(() => import('./pages/NewsletterSignup'));
const NewsletterArchive = lazy(() => import('./pages/NewsletterArchive'));
const MenuCategories = lazy(() => import('./pages/MenuCategories'));
const ConfirmSubscription = lazy(() => import('./pages/ConfirmSubscription'));
const UnsubscribeEmail = lazy(() => import('./pages/UnsubscribeEmail'));
import { MerchCartProvider } from '@/context/MerchCartContext';
const MerchCartDrawer = lazy(() => import('@/components/merch/MerchCartDrawer'));
import RestaurantSchema from './components/RestaurantSchema';
import CanonicalLink from './components/CanonicalLink';
import ReferralCapture from './components/ReferralCapture';

// Suspense fallback — matches the app's initial loading screen so lazy
// page loads feel seamless rather than flashing a blank white page.
function LoadingFallback() {
  return (
    <div className="fixed inset-0 flex items-center justify-center" style={{ backgroundColor: 'var(--vanilla-malt)' }}>
      <div className="text-center">
        <div className="w-12 h-12 border-4 border-gray-200 border-t-midnight-cherry rounded-full animate-spin mx-auto mb-4" style={{ borderTopColor: 'var(--midnight-cherry)' }}></div>
        <p className="font-heading text-obsidian-roast text-sm">Loading Flavor Isle…</p>
      </div>
    </div>
  );
}
// Tasty Threads (Printful) merch store — storefront, checkout, confirmation, admin.

const AuthenticatedApp = () => {
  const { isLoadingAuth, isLoadingPublicSettings, authError, navigateToLogin } = useAuth();
  const location = useLocation();
  const scrollPositions = useRef({});

  // Save the scroll position of the active keep-alive tab as the user scrolls.
  useEffect(() => {
    const onSave = () => {
      if (isKeepAliveTab(location.pathname)) {
        scrollPositions.current[location.pathname] = window.scrollY;
      }
    };
    window.addEventListener('scroll', onSave, { passive: true });
    return () => window.removeEventListener('scroll', onSave);
  }, [location.pathname]);

  // Restore the saved scroll position when landing on a keep-alive tab.
  useEffect(() => {
    if (!isKeepAliveTab(location.pathname)) return;
    const saved = scrollPositions.current[location.pathname] ?? 0;
    const raf = requestAnimationFrame(() =>
      window.scrollTo({ top: saved, left: 0, behavior: 'instant' })
    );
    return () => cancelAnimationFrame(raf);
  }, [location.pathname]);

  if (isLoadingPublicSettings || isLoadingAuth) {
    return (
      <div className="fixed inset-0 flex items-center justify-center" style={{ backgroundColor: 'var(--vanilla-malt)' }}>
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-gray-200 border-t-midnight-cherry rounded-full animate-spin mx-auto mb-4" style={{ borderTopColor: 'var(--midnight-cherry)' }}></div>
          <p className="font-heading text-obsidian-roast text-sm">Loading Flavor Isle…</p>
        </div>
      </div>
    );
  }

  if (authError) {
    if (authError.type === 'user_not_registered') {
      return <UserNotRegisteredError />;
    } else if (authError.type === 'auth_required') {
      navigateToLogin();
      return null;
    }
  }

  const isTabPath = isKeepAliveTab(location.pathname);

  return (
    <main id="main">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[100] focus:rounded-full focus:bg-white focus:px-4 focus:py-2 focus:font-heading focus:text-obsidian-roast focus:shadow-lg">Skip to content</a>
      <FindSmashieBanner />

      {/* Keep-alive bottom-tab routes: stay mounted, toggled with `hidden` so
          view state + scroll survive tab switches instead of remounting. */}
      <div className={location.pathname === '/' ? '' : 'hidden'} aria-hidden={location.pathname !== '/'}>
        <Home />
      </div>
      <div className={location.pathname === '/menu' ? '' : 'hidden'} aria-hidden={location.pathname !== '/menu'}>
        <Menu />
      </div>
      <div className={location.pathname === '/merch' ? '' : 'hidden'} aria-hidden={location.pathname !== '/merch'}>
        <Merch active={location.pathname === '/merch'} />
      </div>
      <div className={location.pathname === '/account' ? '' : 'hidden'} aria-hidden={location.pathname !== '/account'}>
        <AccountNew />
      </div>

      {/* All other routes mount/unmount normally with the page transition. */}
      {!isTabPath && (
        <Suspense fallback={<LoadingFallback />}>
        <AnimatePresence mode="wait">
          <motion.div
            key={location.pathname}
            initial={{ opacity: 0, x: 8 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -8 }}
            transition={{ duration: 0.18, ease: 'easeOut' }}
          >
            <Routes location={location}>
      {/* Public — no login required */}
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />
      <Route path="/reset-password" element={<ResetPassword />} />
      <Route path="/" element={<Home />} />
      <Route path="/about" element={<About />} />
      <Route path="/contact" element={<Contact />} />
      <Route path="/find-smashie" element={<FindSmashie />} />
      <Route path="/faq" element={<Faq />} />
      <Route path="/privacy-policy" element={<PrivacyPolicy />} />
      <Route path="/terms-of-service" element={<TermsOfService />} />
      <Route path="/facebook-ad" element={<FacebookAd />} />
      <Route path="/tasty-threads-ad" element={<TastyThreadsAd />} />
      <Route path="/meet-smashie" element={<MeetSmashie />} />
      <Route path="/feedback" element={<Feedback />} />
      <Route path="/reviews" element={<Reviews />} />
      <Route path="/download" element={<DownloadApp />} />
      <Route path="/sms-signup" element={<SMSSignup />} />
      <Route path="/what-to-expect" element={<BusynessGuide />} />
      <Route path="/connect" element={<Connect />} />
      <Route path="/gallery" element={<Gallery />} />
      <Route path="/staff" element={<Staff />} />
      <Route path="/social-reviews" element={<SocialReviews />} />
      <Route path="/order-status" element={<OrderStatus />} />
      <Route path="/order-alerts" element={<OrderAlerts />} />
      <Route path="/community-news" element={<CommunityNews />} />
      <Route path="/flyer" element={<Navigate to="/admin/ads" replace />} />
      <Route path="/i65-exit-38" element={<I65Exit38 />} />
      <Route path="/mammoth-cave-dining" element={<MammothCaveDining />} />
      <Route path="/corvette-car-clubs" element={<CorvetteCarClubs />} />
      <Route path="/explore-smiths-grove" element={<ExploreSmithsGrove />} />
      <Route path="/smiths-grove" element={<SmithsGrove />} />
      <Route path="/date-night" element={<DateNight />} />
      <Route path="/date-night/for-two" element={<DateNightForTwo />} />
      <Route path="/date-night/for-two/:code" element={<DateNightForTwoInvite />} />
      <Route path="/date-night/invite/:code" element={<DateNightInvite />} />
      <Route path="/date-night/pay/:code" element={<DateNightPay />} />
      <Route path="/group-order" element={<GroupOrderStart />} />
      <Route path="/group-order/:code" element={<GroupOrderRoom />} />
      <Route path="/visit-us" element={<Navigate to="/i65-exit-38" replace />} />
      <Route path="/local-attractions" element={<Navigate to="/i65-exit-38" replace />} />
      <Route path="/newsletter" element={<NewsletterSignup />} />
      <Route path="/newsletter-archive" element={<NewsletterArchive />} />
      <Route path="/menu-categories" element={<MenuCategories />} />
      <Route path="/confirm-subscription" element={<ConfirmSubscription />} />
      <Route path="/unsubscribe" element={<UnsubscribeEmail />} />

      {/* Public — browse & order without an account */}
      <Route path="/menu" element={<Menu />} />
      <Route path="/order" element={<Order />} />
      <Route path="/social" element={<SocialOrder />} />
      <Route path="/checkout" element={<Checkout />} />
      <Route path="/product/:slug" element={<ProductDetail />} />
      <Route path="/combos" element={<Combos />} />
      <Route path="/milkshakes" element={<Milkshakes />} />
      <Route path="/merch" element={<Merch />} />
      <Route path="/merch-checkout" element={<MerchCheckout />} />
      <Route path="/merch-confirmation" element={<MerchConfirmation />} />
      <Route path="/order-confirmation" element={<OrderConfirmation />} />
      <Route path="/pay/:orderNumber" element={<PayPhoneOrder />} />
      <Route path="/pay-square" element={<PaySquare />} />
      <Route path="/pay" element={<PayCard />} />
      {/* Payment links sent before the page moved here: the same page, so a link
          already texted or emailed still opens. */}

      <Route path="/order-status" element={<OrderStatus />} />
      <Route path="/rewards" element={<Rewards />} />

      {/* Login required to view account or admin tools */}
      <Route element={<ProtectedRoute unauthenticatedElement={<Navigate to="/login" replace />} />}>
        <Route path="/account" element={<AccountNew />} />
        <Route path="/admin" element={<AdminDashboard />} />
        <Route path="/admin/menu" element={<AdminMenu />} />
        <Route path="/admin/print-menu" element={<AdminPrintMenu />} />
        <Route path="/admin/ads" element={<AdminAds />} />
        <Route path="/admin/combo-isle" element={<AdminComboIsle />} />
        <Route path="/admin/explore-shops" element={<AdminExploreShops />} />
        <Route path="/admin/ad-photos" element={<AdminAdPhotos />} />
        <Route path="/admin/modifier-photos" element={<AdminModifierPhotos />} />

        <Route path="/admin/orders" element={<AdminOrders />} />
        <Route path="/admin/group-orders" element={<AdminGroupOrders />} />
        <Route path="/admin/merch-categories" element={<AdminMerchCategories />} />
        <Route path="/admin/communications" element={<AdminCommunications />} />
        <Route path="/admin/reviews" element={<AdminReviews />} />
        <Route path="/admin/emails" element={<AdminEmails />} />
        <Route path="/admin/square-logs" element={<AdminSquareLogs />} />
        <Route path="/admin/card-logs" element={<AdminCardLogs />} />
        <Route path="/admin/visitors" element={<AdminVisitors />} />
        <Route path="/admin/kitchen" element={<AdminKitchen />} />
        <Route path="/admin-analytics" element={<AdminAnalytics />} />
        <Route path="/admin/store-settings" element={<AdminStoreSettings />} />
        <Route path="/admin/customers" element={<AdminCustomers />} />
        <Route path="/admin/employee-of-the-month" element={<AdminEmployeeOfMonth />} />
      </Route>

      <Route path="*" element={<PageNotFound />} />
            </Routes>
          </motion.div>
        </AnimatePresence>
        </Suspense>
      )}
    </main>
  );
};

function AppShell() {
  return (
    <AuthProvider>
      <QueryClientProvider client={queryClientInstance}>
        <CartProvider>
          <MerchCartProvider>
            <Router>
              <ScrollToTop />
              <VisitorPageTracker />
              <RestaurantSchema />
              <CanonicalLink />
              <ReferralCapture />
              <AuthenticatedApp />
              <BottomTabBar />
              <MobileHeader />
              <ConsentBanner />
              <HalloweenTheme />
              <SmashieHunt />
              <SmashieDock />
              <Suspense fallback={null}><MerchCartDrawer /></Suspense>
            </Router>
            <Toaster />
            {/* #381 — an item that still owes a required choice opens its own
                sheet here instead of entering the bag. */}
            <RequiredChoiceSheet />
          </MerchCartProvider>
        </CartProvider>
      </QueryClientProvider>
    </AuthProvider>
  );
}

function App() {
  return (
    <ThemeProvider
      attribute="class"
      defaultTheme="system"
      enableSystem
      disableTransitionOnChange
    >
      <AppShell />
    </ThemeProvider>
  );
}

export default App;