import { useTranslation } from 'react-i18next';
import { Link, useLocation } from 'react-router-dom';
import { eventSlugForPath } from '@/config/events/db-events';
import { getEvent } from '@/config/events/registry';
import { PASSPHRASE_LOGIN_ENABLED } from '@/lib/constants';

/** Shown to unverified visitors instead of the opinion CTA. */
export function TTRegisterPrompt() {
  const { t } = useTranslation();
  const { pathname } = useLocation();
  const slug = eventSlugForPath(pathname);
  const joinPath = getEvent(slug)?.routes.landing ?? `/${slug}/join`;
  return (
    <div className="absolute left-1/2 bottom-[125px] -translate-x-1/2 z-30 w-[calc(100%-2rem)] max-w-[360px] flex justify-center">
      <div className="pointer-events-auto flex flex-col items-center gap-1 px-4 py-2.5 rounded-2xl bg-background/95 backdrop-blur-md border border-border/40 shadow-lg text-sm text-foreground text-center">
        <Link to={joinPath} className="text-primary font-medium hover:underline">{t('tt.event.joinLink')}</Link>
        {PASSPHRASE_LOGIN_ENABLED && (
          <button type="button" onClick={() => window.dispatchEvent(new CustomEvent('tt:open-login'))} className="text-xs text-primary hover:underline font-medium">
            {t('tt.alreadyHavePassphrase')}
          </button>
        )}

      </div>
    </div>
  );
}
