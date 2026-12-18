import { Link, useLocation } from 'react-router-dom';
import { Bell, Settings, X, HelpCircle } from 'lucide-react';
import { TopicTitleWithLinks } from '@/components/TopicTitleWithLinks';
import wediumLogo from '@/assets/wedium-logo-rgb-neg.png.asset.json';
import { useTTHeaderController } from './header/useTTHeaderController';
import { TTNotificationsMenu } from './header/TTNotificationsMenu';
import { TTAccountMenu } from './header/TTAccountMenu';
import type { TTHeaderProps } from './header/types';
export type { TTNotification } from './header/types';

export function TTHeader(props: TTHeaderProps) {
  const { topicTitle, onOpenHelp, onMarkAllRead } = props;
  const controller = useTTHeaderController(props);
  const wediumBrand = useLocation().pathname.split('/')[1] === 'wedium';
  const { wedium, t, bellRef, bellOpen, setBellOpen, setAccountOpen, setFiltersOpen, hasUnread, accountRef, accountOpen, setShowLogin } = controller;

  return (
    <>
      <header className="absolute top-0 inset-x-0 z-30 px-3 pointer-events-none bg-background/60 backdrop-blur-sm">
        <div className="flex items-center justify-between pointer-events-auto py-1 border-b border-border/30">
          {/* Baseline-aligned: the logo's ink sits flush with its box bottom, so sharing the
              text baseline keeps both wordmarks on one visual line. */}
          <div className="flex min-w-0 items-baseline gap-2">
          <Link
            to="/"
            className="text-foreground/90 font-medium tracking-tight lowercase text-[13px] leading-none hover:text-foreground transition-colors"
          >
            freemind
          </Link>
          {wediumBrand && <><span className="text-muted-foreground" aria-hidden>×</span><a href="https://wedium.social" target="_blank" rel="noreferrer" className="wedium-wordmark"><img src={wediumLogo.url} alt="Wedium" className="h-[15px] w-auto object-contain" /></a></>}
          </div>

          <div className="flex items-center gap-0.5">
            {onOpenHelp && (
              <button
                onClick={onOpenHelp}
                data-tt-help="help-button"
                className="h-7 w-7 rounded-full flex items-center justify-center text-foreground/80 hover:text-foreground transition-colors"
                aria-label={t('tt.help.open', 'Help')}
              >
                <HelpCircle className="w-4 h-4" />
              </button>
            )}
            <div ref={bellRef}>
              <button
                onClick={() => {
                  const wasOpen = bellOpen;
                  setBellOpen((o) => !o);
                  setAccountOpen(false);
                  setFiltersOpen(false);
                  if (!wasOpen && onMarkAllRead) onMarkAllRead();
                }}
                className="relative h-7 w-7 rounded-full flex items-center justify-center text-foreground/80 hover:text-foreground transition-colors"
                aria-label={t('tt.notifications')}
              >
                <Bell className="w-4 h-4" />
                {hasUnread && (
                  <span className="absolute top-0.5 right-0.5 w-1.5 h-1.5 rounded-full bg-destructive" />
                )}
              </button>
            </div>
            <div ref={accountRef}>
              <button
                onClick={() => {
                  setAccountOpen((o) => !o);
                  setBellOpen(false);
                  setShowLogin(false);
                }}
                data-tt-help="settings"
                className="h-7 w-7 rounded-full flex items-center justify-center text-foreground/80 hover:text-foreground transition-colors"
                aria-label={t('tt.settingsAndGuide', 'Settings & guide')}
              >
                {accountOpen ? <X className="w-4 h-4" /> : <Settings className="w-4 h-4" />}
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Topic question — fixed-height band directly under the slim header row.
          Uses a top-anchored gradient so it stays legible whether the nebula
          background reaches this area (short viewports) or not (tall viewports). */}
      <div
        aria-hidden
        className="absolute left-0 right-0 z-20 pointer-events-none bg-gradient-to-b from-background/85 via-background/60 to-transparent"
        style={{ top: 28, height: 104 }}
      />
      <div
        className="absolute left-0 right-0 z-30 flex items-center justify-center px-7 text-center pointer-events-auto"
        style={{ top: 36, height: 76 }}
      >
        <h1
          className="font-serif italic leading-snug text-foreground line-clamp-2 px-2"
          style={{ fontSize: 'clamp(1.05rem, 4.4vw, 1.45rem)' }}
        >
          <TopicTitleWithLinks title={topicTitle} />
        </h1>
      </div>



      <TTNotificationsMenu {...props} controller={controller} />
      <TTAccountMenu {...props} controller={controller} />
    </>
  );
}
