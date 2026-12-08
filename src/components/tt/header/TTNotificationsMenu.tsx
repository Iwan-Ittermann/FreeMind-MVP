import { Link } from 'react-router-dom';
import { Bell, BellOff, SlidersHorizontal, MessageSquare, MessageCircle, Sparkles, Smartphone, Mail } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import type { NotificationFilters } from '@/lib/tt-notification-prefs';
import { needsInstallFirst } from '@/lib/web-push';
import type { TTHeaderProps } from './types';
import type { TTHeaderController } from './useTTHeaderController';

const FILTER_ITEMS: {
  key: keyof NotificationFilters;
  iconEl: React.ReactNode;
  labelKey: string;
  disabled?: boolean;
}[] = [
  { key: 'newOpinion', iconEl: <Bell className="w-3.5 h-3.5" />, labelKey: 'tt.notifFilter.newOpinion' },
  { key: 'newMessage', iconEl: <MessageSquare className="w-3.5 h-3.5" />, labelKey: 'tt.notifFilter.newMessage' },
  { key: 'bridgePoints', iconEl: <Sparkles className="w-3.5 h-3.5" />, labelKey: 'tt.notifFilter.bridgePoints' },

  { key: 'newChat', iconEl: <MessageCircle className="w-3.5 h-3.5" />, labelKey: 'tt.notifFilter.newChat' },
  { key: 'newHighlight', iconEl: <Sparkles className="w-3.5 h-3.5" />, labelKey: 'tt.notifFilter.newHighlight', disabled: true },
];

export function TTNotificationsMenu({ controller, notifications = [], activeTopicId, hideEventChannels = false }: Pick<TTHeaderProps, 'notifications' | 'activeTopicId' | 'hideEventChannels'> & { controller: TTHeaderController }) {
  const { bellOpen, bellDropdownRef, t, subscribedHere, toggleSubscribeHere, filtersOpen, setFiltersOpen, filters, toggleFilter, pushStatus, pushBusy, togglePush, digestBusy, toggleDigestOptIn, digestOptIn, user, setBellOpen } = controller;
  return (
      <AnimatePresence>
        {bellOpen && (
          <motion.div
            ref={bellDropdownRef}
            initial={{ opacity: 0, y: -8, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.96 }}
            transition={{ type: 'spring', stiffness: 360, damping: 28 }}
            style={{ transformOrigin: '90% 0%' }}
            className="absolute top-12 right-12 z-40 w-72 rounded-2xl bg-background/95 backdrop-blur-xl border border-border/40 shadow-2xl overflow-hidden pointer-events-auto"
          >
            <div className="px-4 py-3 border-b border-border/30 flex items-center justify-between">
              <h3 className="text-sm font-semibold">{t('tt.notifications')}</h3>
              <div className="flex items-center gap-1">
                {activeTopicId && (
                  <button
                    onClick={toggleSubscribeHere}
                    className={`p-1 rounded-md transition-colors ${subscribedHere ? 'bg-primary/10 text-primary' : 'text-muted-foreground hover:text-foreground'}`}
                    aria-label={subscribedHere ? t('tt.notifySubscribeOff', 'Turn off') : t('tt.notifySubscribeOn', 'Turn on')}
                    title={subscribedHere ? t('tt.subscribed') : t('tt.notSubscribed')}
                  >
                    {subscribedHere ? <Bell className="w-3.5 h-3.5" /> : <BellOff className="w-3.5 h-3.5" />}
                  </button>
                )}
                <button
                  onClick={() => setFiltersOpen((o) => !o)}
                  className={`p-1 rounded-md transition-colors ${filtersOpen ? 'bg-primary/10 text-primary' : 'text-muted-foreground hover:text-foreground'}`}
                  aria-label={t('tt.notifFilterTitle')}
                >
                  <SlidersHorizontal className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Inline filter panel */}
            <AnimatePresence>
              {filtersOpen && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.2 }}
                  className="overflow-hidden border-b border-border/30"
                >
                  <div className="px-3 py-2 space-y-0.5">
                    {FILTER_ITEMS.map((item) => (
                      <button
                        key={item.key}
                        onClick={() => !item.disabled && toggleFilter(item.key)}
                        disabled={item.disabled}
                        className={`w-full flex items-center gap-2 px-2 py-1.5 rounded-lg text-left text-xs transition-colors ${
                          item.disabled
                            ? 'opacity-40 cursor-not-allowed'
                            : filters[item.key]
                              ? 'bg-primary/10 text-foreground'
                              : 'text-muted-foreground hover:bg-muted/50'
                        }`}
                      >
                        <div className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 ${
                          filters[item.key] && !item.disabled ? 'text-primary' : 'text-muted-foreground'
                        }`}>
                          {item.iconEl}
                        </div>
                        <span className="flex-1">{t(item.labelKey)}</span>
                        {!item.disabled && (
                          <div className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 transition-colors ${
                            filters[item.key] ? 'bg-primary border-primary text-primary-foreground' : 'border-border'
                          }`}>
                            {filters[item.key] && (
                              <svg className="w-2.5 h-2.5" viewBox="0 0 12 12" fill="none">
                                <path d="M2 6l3 3 5-6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                              </svg>
                            )}
                          </div>
                        )}
                        {item.disabled && (
                          <span className="text-[9px] uppercase tracking-wider text-muted-foreground">
                            {t('tt.notifFilter.comingSoon')}
                          </span>
                        )}
                      </button>
                    ))}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {!hideEventChannels && pushStatus !== 'unsupported' && (
              <div className="px-3 py-2 border-b border-border/30">
                <button
                  onClick={togglePush}
                  disabled={pushBusy || pushStatus === 'blocked'}
                  className={`w-full flex items-center gap-2 px-2 py-1.5 rounded-lg text-left text-xs transition-colors ${
                    pushStatus === 'on' ? 'bg-primary/10 text-foreground' : 'text-muted-foreground hover:bg-muted/50'
                  } ${pushStatus === 'blocked' ? 'opacity-50 cursor-not-allowed' : ''}`}
                >
                  <div className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 ${pushStatus === 'on' ? 'text-primary' : 'text-muted-foreground'}`}>
                    <Smartphone className="w-3.5 h-3.5" />
                  </div>
                  <span className="flex-1">
                    {t('tt.push.toggle', 'Push-Benachrichtigungen aufs Handy')}
                  </span>
                  <div className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 transition-colors ${
                    pushStatus === 'on' ? 'bg-primary border-primary text-primary-foreground' : 'border-border'
                  }`}>
                    {pushStatus === 'on' && (
                      <svg className="w-2.5 h-2.5" viewBox="0 0 12 12" fill="none">
                        <path d="M2 6l3 3 5-6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    )}
                  </div>
                </button>
                {pushStatus === 'blocked' && (
                  <p className="px-2 pt-1 text-[10px] text-muted-foreground">
                    {t('tt.push.previewHint', 'Push funktioniert nur in der veröffentlichten App.')}
                  </p>
                )}
                {pushStatus !== 'blocked' && needsInstallFirst() && (
                  <p className="px-2 pt-1 text-[10px] text-muted-foreground">
                    {t('tt.push.iosHint', 'iPhone: zuerst über „Teilen → Zum Home-Bildschirm“ installieren, dann hier aktivieren.')}
                  </p>
                )}
              </div>
            )}

            <div className={`px-3 py-2 border-b border-border/30 ${hideEventChannels ? "hidden" : ""}`}>

              <button
                onClick={toggleDigestOptIn}
                disabled={digestBusy}
                className={`w-full flex items-center gap-2 px-2 py-1.5 rounded-lg text-left text-xs transition-colors ${
                  digestOptIn ? 'bg-primary/10 text-foreground' : 'text-muted-foreground hover:bg-muted/50'
                }`}
              >
                <div className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 ${digestOptIn ? 'text-primary' : 'text-muted-foreground'}`}>
                  <Mail className="w-3.5 h-3.5" />
                </div>
                <span className="flex-1">
                  {t('tt.digest.emailToggle', 'Tägliche Kurz-Mail: dein Tag, Top 5, Neues')}
                </span>
                <div className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 transition-colors ${
                  digestOptIn ? 'bg-primary border-primary text-primary-foreground' : 'border-border'
                }`}>
                  {digestOptIn && (
                    <svg className="w-2.5 h-2.5" viewBox="0 0 12 12" fill="none">
                      <path d="M2 6l3 3 5-6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  )}
                </div>
              </button>
              {!user && (
                <p className="px-2 pt-1 text-[10px] text-muted-foreground">
                  {t('tt.report.needsLogin', 'Bitte melde dich an, um die Tagesmail zu erhalten.')}
                </p>
              )}
            </div>

            <div className="max-h-72 overflow-auto">
              {notifications.length === 0 ? (
                <p className="text-xs text-muted-foreground text-center py-6 px-4">
                  {t('tt.noNotifications')}
                </p>
              ) : (
                <ul className="divide-y divide-border/20">
                  {notifications.map((n) => (
                    <li
                      key={n.id}
                      className="px-4 py-2.5 hover:bg-muted/40 cursor-pointer"
                    >
                      <p className={`text-sm ${n.unread ? 'font-semibold' : 'text-foreground/80'}`}>
                        {n.title}
                      </p>
                      {n.body && (
                        <p className="text-xs text-muted-foreground mt-0.5">{n.body}</p>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </div>
            <Link
              to="/benachrichtigungen"
              onClick={() => setBellOpen(false)}
              className="block border-t border-border/30 px-4 py-2.5 text-center text-xs text-muted-foreground hover:bg-muted/40 hover:text-foreground"
            >
              {t('tt.allNotifications', 'Alle Benachrichtigungen')}
            </Link>

          </motion.div>
        )}
      </AnimatePresence>

  );
}
