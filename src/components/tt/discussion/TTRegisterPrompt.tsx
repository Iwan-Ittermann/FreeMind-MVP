import { useTranslation } from 'react-i18next';
import { openDemoAccess } from '@/components/tt/TTDemoAccessPanel';
import { PASSPHRASE_LOGIN_ENABLED } from '@/lib/constants';

/** Shown to unverified visitors instead of the opinion CTA. */
export function TTRegisterPrompt({ partnerLink }: { partnerLink?: { href: string; label: string } }) {
  const { t } = useTranslation();
  return (
    <div className="absolute left-1/2 bottom-[125px] -translate-x-1/2 z-30 w-[calc(100%-2rem)] max-w-[360px] flex justify-center">
      <div className="pointer-events-auto flex flex-col items-center gap-1 px-4 py-2.5 rounded-2xl bg-background/95 backdrop-blur-md border border-border/40 shadow-lg text-sm text-foreground text-center">
        <div className="inline-flex flex-wrap justify-center items-center gap-x-1.5">
          <span>{t('tt.registerToParticipate')}</span>
          {partnerLink && (
            <a href={partnerLink.href} className="text-primary hover:underline font-medium">
              {partnerLink.label}
            </a>
          )}
          <span>{t('tt.registerToParticipateSuffix')}</span>
        </div>
        {PASSPHRASE_LOGIN_ENABLED && (
          <button type="button" onClick={() => window.dispatchEvent(new CustomEvent('tt:open-login'))} className="text-xs text-primary hover:underline font-medium">
            {t('tt.alreadyHavePassphrase')}
          </button>
        )}
        <button type="button" onClick={openDemoAccess} className="text-xs text-primary hover:underline font-medium">
          {t('tt.demo.openLink')}
        </button>
      </div>
    </div>
  );
}
