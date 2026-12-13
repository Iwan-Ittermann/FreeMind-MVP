import { useState, useRef, useEffect } from 'react';
import { isDemoSession } from '@/lib/demo-session';
import { useTranslation } from 'react-i18next';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { forgetDevicePassphrase } from '@/lib/device-passphrase';
import { useArrowModePref } from '@/hooks/useArrowModePref';
import { useBackgroundPref } from '@/hooks/useBackgroundPref';
import { useStreamSpiralPref } from '@/hooks/useStreamSpiralPref';
import { type NotificationFilters, getGlobalFilters, setGlobalFilters, getPrefs, setPrefs } from '@/lib/tt-notification-prefs';
import { clearDemoAccess } from '@/components/tt/TTDemoAccessPanel';
import { useWediumPresentation } from '@/contexts/DiscussionPresentationContext';
import { getPushStatus, subscribeToPush, unsubscribeFromPush, syncPushFilters } from '@/lib/web-push';
import type { TTHeaderProps } from './types';

export function useTTHeaderController({ notifications = [], activeTopicId }: TTHeaderProps) {
  const wedium = useWediumPresentation();
  const [deleteBusy, setDeleteBusy] = useState(false);

  const { t } = useTranslation();
  const { user } = useAuth();
  const { arrowMode, setArrowMode } = useArrowModePref();
  const { bgStyle, setBgStyle } = useBackgroundPref();
  const { showStreamSpiral, toggleStreamSpiral } = useStreamSpiralPref();
  const [accountOpen, setAccountOpen] = useState(false);
  const [bellOpen, setBellOpen] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [showLogin, setShowLogin] = useState(false);
  const [filters, setFilters] = useState<NotificationFilters>(getGlobalFilters);
  const [subscribedHere, setSubscribedHere] = useState(false);
  const [digestOptIn, setDigestOptIn] = useState(true);
  const [digestBusy, setDigestBusy] = useState(false);
  const accountRef = useRef<HTMLDivElement>(null);
  const bellRef = useRef<HTMLDivElement>(null);
  const bellDropdownRef = useRef<HTMLDivElement>(null);
  const accountDropdownRef = useRef<HTMLDivElement>(null);

  const hasUnread = notifications.some((n) => n.unread);

  useEffect(() => {
    if (!activeTopicId) return;
    const sync = () => setSubscribedHere(!!getPrefs(activeTopicId)?.enabled);
    sync();
    window.addEventListener('tt:subscription-changed', sync);
    return () => window.removeEventListener('tt:subscription-changed', sync);
  }, [activeTopicId]);

  const toggleSubscribeHere = () => {
    if (!activeTopicId) return;
    const next = !subscribedHere;
    setPrefs(activeTopicId, { enabled: next });
    setSubscribedHere(next);
    window.dispatchEvent(
      new CustomEvent('tt:subscription-changed', { detail: { topicId: activeTopicId, enabled: next } }),
    );
  };

  // Daily unread-notification digest opt-in (default on).
  useEffect(() => {
    if (!user || isDemoSession()) {
      setDigestOptIn(true);
      return;
    }
    let cancelled = false;
    supabase.rpc('get_notification_digest_opt_in').then(({ data }) => {
      if (!cancelled) setDigestOptIn(data !== false);
    });
    return () => {
      cancelled = true;
    };
  }, [user]);

  const toggleDigestOptIn = async () => {
    if (!user) {
      toast.error(t('tt.digest.needsLogin', 'Bitte melde dich an, um die E-Mail-Einstellung zu ändern.'));
      return;
    }
    const next = !digestOptIn;
    setDigestBusy(true);
    const { data, error } = await supabase.rpc('set_notification_digest_opt_in', { _enabled: next });
    setDigestBusy(false);
    if (error || data !== true) {
      toast.error(t('tt.report.noEmail', 'Für dieses Konto ist keine E-Mail-Adresse hinterlegt.'));
      return;
    }
    setDigestOptIn(next);
    toast.success(
      next
        ? t('tt.digest.on', 'Tägliche Kurz-Mail aktiviert')
        : t('tt.digest.off', 'Tägliche Kurz-Mail abbestellt'),
    );
  };

  const handleSignOut = async () => {
    clearDemoAccess();
    forgetDevicePassphrase();
    await supabase.auth.signOut({ scope: 'local' });
    setAccountOpen(false);
    setShowLogin(false);
    toast.success(t('config.signedOut', 'Signed out'));
    // Demo/test sessions must fall back to the lock screen.
    window.location.reload();
  };

  // Single-topic build: flat notification list (no per-topic grouping).

  useEffect(() => {
    if (!accountOpen && !bellOpen) return;
    const onDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (accountOpen && accountRef.current && !accountRef.current.contains(target) && (!accountDropdownRef.current || !accountDropdownRef.current.contains(target))) {
        setAccountOpen(false);
        setShowLogin(false);
      }
      if (bellOpen && bellRef.current && !bellRef.current.contains(target) && (!bellDropdownRef.current || !bellDropdownRef.current.contains(target))) {
        setBellOpen(false);
        setFiltersOpen(false);
      }
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, [accountOpen, bellOpen]);

  // Allow other parts of the app (e.g. the "register" notice) to open the login form
  useEffect(() => {
    const openLogin = () => {
      setAccountOpen(true);
      setShowLogin(true);
    };
    window.addEventListener('tt:open-login', openLogin);
    return () => window.removeEventListener('tt:open-login', openLogin);
  }, []);


  const toggleFilter = (key: keyof NotificationFilters) => {
    setFilters((f) => {
      const next = { ...f, [key]: !f[key] };
      setGlobalFilters(next);
      void syncPushFilters(next);
      window.dispatchEvent(new CustomEvent('tt:subscription-changed'));
      return next;
    });
  };

  // ── Web Push (installed home-screen app) ──
  const [pushStatus, setPushStatus] = useState<'unsupported' | 'blocked' | 'off' | 'on'>('off');
  const [pushBusy, setPushBusy] = useState(false);

  useEffect(() => {
    let cancelled = false;
    getPushStatus().then((s) => {
      if (!cancelled) setPushStatus(s);
    });
    return () => {
      cancelled = true;
    };
  }, [user]);

  const togglePush = async () => {
    setPushBusy(true);
    try {
      if (pushStatus === 'on') {
        await unsubscribeFromPush();
        setPushStatus('off');
        toast.success(t('tt.push.off', 'Push-Benachrichtigungen aus'));
        return;
      }
      const result = await subscribeToPush();
      if (result === 'subscribed') {
        setPushStatus('on');
        await syncPushFilters(filters);
        toast.success(t('tt.push.on', 'Push-Benachrichtigungen aktiviert'));
      } else if (result === 'needs-install') {
        toast.error(
          t('tt.push.needsInstall', 'Auf dem iPhone zuerst über „Teilen → Zum Home-Bildschirm“ installieren.'),
        );
      } else if (result === 'needs-login') {
        toast.error(t('tt.push.needsLogin', 'Bitte melde dich an, um Push zu aktivieren.'));
      } else if (result === 'denied') {
        toast.error(t('tt.push.denied', 'Benachrichtigungen sind im Gerät blockiert.'));
      } else if (result === 'blocked') {
        toast.error(t('tt.push.previewHint', 'Push funktioniert nur in der veröffentlichten App.'));
      } else if (result === 'unsupported') {
        toast.error(t('tt.push.unsupported', 'Dieses Gerät unterstützt kein Web-Push.'));
      } else {
        toast.error(t('tt.push.error', 'Push konnte nicht aktiviert werden.'));
      }
    } finally {
      setPushBusy(false);
    }
  };

  return { wedium, deleteBusy, setDeleteBusy, t, user, arrowMode, setArrowMode, bgStyle, setBgStyle, showStreamSpiral, toggleStreamSpiral, accountOpen, setAccountOpen, bellOpen, setBellOpen, filtersOpen, setFiltersOpen, showLogin, setShowLogin, filters, subscribedHere, digestOptIn, digestBusy, accountRef, bellRef, bellDropdownRef, accountDropdownRef, hasUnread, toggleSubscribeHere, toggleDigestOptIn, handleSignOut, toggleFilter, pushStatus, pushBusy, togglePush };
}

export type TTHeaderController = ReturnType<typeof useTTHeaderController>;
