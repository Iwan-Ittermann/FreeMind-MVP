import { useAllEvents } from '@/hooks/useAllEvents';
import { useEventPhaseSettings } from '@/hooks/useEventPhaseSettings';
import { useParams, useSearchParams } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import Discussion from './Discussion';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { loginWithPassphrase } from '@/lib/passphrase-login';

/** Switch entire discussion instances, never their topic IDs in place. */
/** Rendered at /:slug/go; the slug pins the event's presentation. Before start the real topic shows its lock screen. */
export default function EventGo() {
  const { slug } = useParams<{ slug: string }>();
  const [params] = useSearchParams();
  const eventSlug = slug && slug !== 'berlin' ? slug : undefined;
  const embedded = params.get('embed') === '1';
  const standalone = !!eventSlug;
  const presentationSlug = eventSlug ?? (embedded && params.get('presentation') === 'wedium' ? 'wedium' : undefined);
  const wediumPresentation = presentationSlug === 'wedium';
  // Dataset choice only applies to the embedded freemind player; /go and every Wedium view show the AI simulation.
  const dataset = embedded && !wediumPresentation && params.get('dataset') === 'august' ? 'august' : 'social';
  const { t, i18n } = useTranslation();
  const events = useAllEvents();
  const nativeEvent = events.data?.find(e => e.slug === slug && !!e.phase);
  const lang = params.get('lang');
  const [embedInteractive, setEmbedInteractive] = useState(false);
  // /go defaults to the eye artwork, but the gear-menu toggle must keep working.
  useState(() => {
    if (embedded || standalone) return;
    try { if (!localStorage.getItem('tt-bg-style')) localStorage.setItem('tt-bg-style', 'eye'); } catch { /* ignore */ }
  });
  useEffect(() => {
    if (!embedded) return;
    const receive = (event: MessageEvent) => {
      if (event.origin !== window.location.origin || event.source !== window.parent) return;
      if (event.data?.type === 'freemind:embed-interaction' && typeof event.data.active === 'boolean') setEmbedInteractive(event.data.active);
    };
    window.addEventListener('message', receive);
    return () => window.removeEventListener('message', receive);
  }, [embedded]);
  useEffect(() => {
    if (embedded && (lang === 'de' || lang === 'en')) void i18n.changeLanguage(lang);
  }, [embedded, lang, i18n]);
  // One-click login from mail links (?p=passphrase); the parameter is removed right away.
  const queryClient = useQueryClient();
  const magicPhrase = embedded ? null : params.get('p');
  const [magicBusy, setMagicBusy] = useState(!!magicPhrase);
  useEffect(() => {
    if (!magicPhrase) return;
    const url = new URL(window.location.href);
    url.searchParams.delete('p');
    window.history.replaceState(null, '', url.pathname + url.search + url.hash);
    void loginWithPassphrase(magicPhrase).then((res) => {
      if (res.ok) {
        void queryClient.invalidateQueries();
        toast.success(i18n.language === 'en' ? 'You are signed in.' : 'Du bist eingeloggt.');
      } else {
        toast.error(i18n.language === 'en' ? 'Login link invalid. Enter your passphrase via the gear menu.' : 'Login-Link ungültig. Gib deine Passphrase über das Zahnrad ein.');
      }
      setMagicBusy(false);
    });
  }, [magicPhrase, queryClient, i18n]);
  const { data: config, isLoading } = useEventPhaseSettings();
  if (isLoading || events.isLoading || !config || magicBusy) return <div className="fixed inset-0 bg-background" aria-busy="true" />;
  // Only embeds (and setups without a real topic) show the showcase sim; before start the real topic shows its lock screen.
  if (events.error || (nativeEvent && !nativeEvent.topicShortCode)) return <div role="alert" className="min-h-screen bg-background text-foreground p-8">{t('admin.fake.noTopic')}</div>;
  const preview = !nativeEvent && (embedded || !config.realShortCode);
  return <Discussion key={nativeEvent?.slug ?? (preview ? `event-preview-${dataset}` : 'event-live')} nativeEvent={nativeEvent} simDataset={dataset} mode={preview ? 'sim' : 'real'} eventPreview={preview} embedded={embedded} embedInteractive={embedInteractive} presentationSlug={presentationSlug} />;
}