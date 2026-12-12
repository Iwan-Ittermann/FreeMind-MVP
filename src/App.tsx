import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate, useLocation, useParams } from "react-router-dom";
import { useAllEvents } from "@/hooks/useAllEvents";
import { isKnownEventSlug } from "@/config/events/db-events";
import { TutorialProvider } from "@/contexts/TutorialContext";
import { ChatTutorialProvider } from "@/contexts/ChatTutorialContext";
import { useDynamicSiteTitle } from "@/hooks/useDynamicSiteTitle";
import { useGlobalPresence } from "@/hooks/useGlobalPresence";
import { FreeMindThemeProvider } from "@/themes/ThemeContext";
import Admin from "./pages/Admin";
import EventAdmin from "./pages/EventAdmin";
import EventJoin from "./pages/EventJoin";
import EventConfirm from "./pages/EventConfirm";

import Legal from "./pages/Legal";
import Discussion from "./pages/Discussion";
import EventGo from "./pages/EventGo";
import Landing from "./pages/Landing";
import LandingClassic from "./pages/LandingClassic";
import Wedium from "./pages/Wedium";
import Gutefrage from "./pages/Gutefrage";
import Confirm from "./pages/Confirm";
import Unsubscribe from "./pages/Unsubscribe";
import Fragen from "./pages/Fragen";
import Sogehts from "./pages/Sogehts";
import Bericht from "./pages/Bericht";
import NotificationsPage from "./pages/Notifications";
import PassphraseRecall from "./pages/PassphraseRecall";
import SlideAssets from "./pages/SlideAssets";


import { VerificationDialog } from "@/components/VerificationDialog";
import { ErrorBoundary } from "@/components/ErrorBoundary";

const queryClient = new QueryClient();

function AppContent() {
  useDynamicSiteTitle();

  return (
    <>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <ErrorBoundary>
          <AppRoutes />
        </ErrorBoundary>
      </BrowserRouter>
      <VerificationDialog />
    </>
  );
}

/** Old /go links (mails, embeds) keep working with their query string. */
function LegacyGoRedirect() {
  const { search, hash } = useLocation();
  return <Navigate to={`/berlin/go${search}${hash}`} replace />;
}

function KnownEventGo() {
  const { slug = '' } = useParams<{ slug: string }>();
  const { isLoading } = useAllEvents();
  if (slug === 'main') return <Navigate to="/berlin/go" replace />;
  if (!isKnownEventSlug(slug) && isLoading) return <div className="fixed inset-0 bg-background" aria-busy="true" />;
  if (!isKnownEventSlug(slug)) return <Navigate to="/" replace />;
  return <EventGo key={slug} />;
}

function AppRoutes() {
  useGlobalPresence();

  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      {/* Unlinked backup of the previous start page; point "/" here to roll back. */}
      <Route path="/2" element={<LandingClassic />} />
      <Route path="/wedium" element={<Wedium />} />
      <Route path="/wedium/confirm" element={<Confirm wedium />} />
      <Route path="/gutefrage" element={<Gutefrage />} />
      <Route path="/gutefrage/confirm" element={<Confirm gutefrage />} />
      <Route path="/gutefrage/admin" element={<Navigate to="/admin/gutefrage" replace />} />
      <Route path="/go" element={<LegacyGoRedirect />} />
      <Route path="/aug-test" element={<Discussion mode="archive" />} />
      <Route path="/test" element={<Navigate to="/" replace />} />
      <Route path="/sim" element={<Navigate to="/berlin/go" replace />} />
      <Route path="/confirm" element={<Confirm />} />

      <Route path="/unsubscribe" element={<Unsubscribe />} />
      <Route path="/legal" element={<Legal />} />
      <Route path="/passphrase-vergessen" element={<PassphraseRecall />} />
      <Route path="/faq" element={<Fragen />} />
      <Route path="/sogehts" element={<Sogehts />} />
      <Route path="/slide-assets" element={<SlideAssets />} />
      <Route path="/bericht" element={<Bericht />} />
      <Route path="/benachrichtigungen" element={<NotificationsPage />} />


      <Route path="/aug-test/admin" element={<Navigate to="/admin/berlin" replace />} />
      <Route path="/wedium/admin" element={<Navigate to="/admin/wedium" replace />} />
      <Route path="/admin" element={<Admin />} />
      <Route path="/admin/main" element={<Navigate to="/admin/berlin" replace />} />
      <Route path="/admin/:slug" element={<EventAdmin />} />

      {/* Shared pages for dashboard-created events (landing pages stay hand-built). */}
      <Route path="/:slug/join" element={<EventJoin />} />
      <Route path="/:slug/confirm" element={<EventConfirm />} />
      <Route path="/:slug/go" element={<KnownEventGo />} />

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <FreeMindThemeProvider>
        <TutorialProvider>
          <ChatTutorialProvider>
            <AppContent />
          </ChatTutorialProvider>
        </TutorialProvider>
      </FreeMindThemeProvider>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
