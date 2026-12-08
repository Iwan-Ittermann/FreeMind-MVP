import { Link } from 'react-router-dom';
import { Waves, Scale, MoveUpRight, Orbit, Sparkles, CircleHelp, Trash2, LogOut } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'sonner';
import { AuthForm } from '@/components/AuthForm';
import { PASSPHRASE_LOGIN_ENABLED } from '@/lib/constants';
import type { TTHeaderProps } from './types';
import type { TTHeaderController } from './useTTHeaderController';

export function TTAccountMenu({ controller, onOpenStream, onRestartTour, onDeleteOpinion, passphraseSwitch = false, hideEventChannels = false }: Pick<TTHeaderProps, 'onOpenStream' | 'onRestartTour' | 'onDeleteOpinion' | 'passphraseSwitch' | 'hideEventChannels'> & { controller: TTHeaderController }) {
  const { accountOpen, accountDropdownRef, setAccountOpen, t, setArrowMode, arrowMode, wedium, setBgStyle, bgStyle, toggleStreamSpiral, showStreamSpiral, setShowLogin, deleteBusy, setDeleteBusy, user, handleSignOut, showLogin } = controller;
  return (
      <AnimatePresence>
        {accountOpen && (
          <motion.div
            ref={accountDropdownRef}
            initial={{ opacity: 0, y: -8, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.96 }}
            transition={{ type: 'spring', stiffness: 360, damping: 28 }}
            style={{ transformOrigin: '95% 0%' }}
            className="absolute top-12 right-3 z-40 w-72 space-y-2 pointer-events-auto"
          >
            <div className="rounded-2xl bg-background/95 backdrop-blur-xl border border-border/40 shadow-2xl p-3">
              {onOpenStream && (
                <button
                  onClick={() => { setAccountOpen(false); onOpenStream(); }}
                  className="w-full flex items-center gap-2 px-2 py-1.5 rounded-lg text-left text-xs text-muted-foreground hover:bg-muted/50 hover:text-foreground transition-colors"
                >
                  <div className="w-5 h-5 rounded-full flex items-center justify-center shrink-0 text-primary"><Waves className="w-3.5 h-3.5" /></div>
                  <span className="flex-1">{t('tt.openStream')}</span>
                </button>
              )}

              <Link
                to="/legal"
                onClick={() => setAccountOpen(false)}
                className="w-full flex items-center gap-2 px-2 py-1.5 rounded-lg text-left text-xs text-muted-foreground hover:bg-muted/50 hover:text-foreground transition-colors"
              >
                <div className="w-5 h-5 rounded-full flex items-center justify-center shrink-0"><Scale className="w-3.5 h-3.5" /></div>
                <span className="flex-1">{t('tt.imprint')}</span>
              </Link>
              <button
                onClick={() => setArrowMode(!arrowMode)}
                className={`w-full flex items-center gap-2 px-2 py-1.5 rounded-lg text-left text-xs transition-colors ${
                  arrowMode ? 'bg-primary/10 text-foreground' : 'text-muted-foreground hover:bg-muted/50'
                }`}
              >
                <div className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 ${arrowMode ? 'text-primary' : 'text-muted-foreground'}`}>
                  <MoveUpRight className="w-3.5 h-3.5" />
                </div>
                <span className="flex-1">{t('tt.arrowModeToggle', 'Chats als Pfeile zeigen')}</span>
                <div className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 transition-colors ${
                  arrowMode ? 'bg-primary border-primary text-primary-foreground' : 'border-border'
                }`}>
                  {arrowMode && (
                    <svg className="w-2.5 h-2.5" viewBox="0 0 12 12" fill="none">
                      <path d="M2 6l3 3 5-6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  )}
                </div>
              </button>

              {!wedium && (
              <button
                onClick={() => setBgStyle(bgStyle === 'eye' ? 'cosmos' : 'eye')}
                className={`w-full flex items-center gap-2 px-2 py-1.5 rounded-lg text-left text-xs transition-colors ${
                  bgStyle === 'eye' ? 'bg-primary/10 text-foreground' : 'text-muted-foreground hover:bg-muted/50'
                }`}
              >
                <div className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 ${bgStyle === 'eye' ? 'text-primary' : 'text-muted-foreground'}`}>
                  <Orbit className="w-3.5 h-3.5" />
                </div>
                <span className="flex-1">
                  {t('tt.backgroundToggleEye', 'Hintergrund: Auge')}
                </span>
                <div className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 transition-colors ${
                  bgStyle === 'eye' ? 'bg-primary border-primary text-primary-foreground' : 'border-border'
                }`}>
                  {bgStyle === 'eye' && (
                    <svg className="w-2.5 h-2.5" viewBox="0 0 12 12" fill="none">
                      <path d="M2 6l3 3 5-6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  )}
                </div>
              </button>
              )}

              {!wedium && (
               <button
                onClick={toggleStreamSpiral}
                className={`w-full flex items-center gap-2 px-2 py-1.5 rounded-lg text-left text-xs transition-colors ${
                  showStreamSpiral ? 'bg-primary/10 text-foreground' : 'text-muted-foreground hover:bg-muted/50'
                }`}
              >
                <div className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 ${showStreamSpiral ? 'text-primary' : 'text-muted-foreground'}`}>
                  <Sparkles className="w-3.5 h-3.5" />
                </div>
                <span className="flex-1">{t('tt.streamSpiralToggle', 'Stream-Spirale zeigen')}</span>
                <div className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 transition-colors ${
                  showStreamSpiral ? 'bg-primary border-primary text-primary-foreground' : 'border-border'
                }`}>
                  {showStreamSpiral && (
                    <svg className="w-2.5 h-2.5" viewBox="0 0 12 12" fill="none">
                      <path d="M2 6l3 3 5-6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  )}
                </div>
              </button>
              )}

              {onRestartTour && (

                <button
                  onClick={() => {
                    setAccountOpen(false);
                    setShowLogin(false);
                    onRestartTour();
                  }}
                  className="mt-3 w-full flex items-center justify-center gap-1.5 rounded-md px-2 py-2 text-xs text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
                >
                  <CircleHelp className="w-3.5 h-3.5" />
                  {t('tt.restartTour')}
                </button>
              )}


              {onDeleteOpinion && (
                <button
                  onClick={async () => {
                    if (deleteBusy) return;
                    if (!window.confirm(t('tt.deleteOpinionConfirm', 'Delete your opinion and all its conversations?'))) return;
                    setDeleteBusy(true);
                    try {
                      await onDeleteOpinion();
                      setAccountOpen(false);
                      toast.success(t('tt.deleteOpinionDone', 'Your opinion was deleted.'));
                    } catch {
                      toast.error(t('tt.deleteOpinionFailed', 'Could not delete your opinion.'));
                    } finally {
                      setDeleteBusy(false);
                    }
                  }}
                  disabled={deleteBusy}
                  className="mt-3 w-full flex items-center justify-center gap-1.5 rounded-md px-2 py-2 text-xs text-destructive hover:bg-destructive/10 transition-colors disabled:opacity-50"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  {t('tt.deleteOpinion', 'Delete my opinion')}
                </button>
              )}

              {passphraseSwitch && user && (() => {
                let phrase: string | null = null;
                try { phrase = localStorage.getItem('freemind_silent_phrase'); } catch { /* ignore */ }
                return phrase ? (
                  <div className="mt-3 rounded-md border border-border/40 px-2 py-2 text-[11px]">
                    <p className="text-muted-foreground">{t('tt.yourPassphrase', 'Deine Passphrase')}</p>
                    <p className="font-mono text-foreground select-all break-all">{phrase}</p>
                  </div>
                ) : null;
              })()}

              {user && !hideEventChannels && (
                <button
                  onClick={handleSignOut}
                  className="mt-3 w-full flex items-center justify-center gap-1.5 rounded-md px-2 py-2 text-xs text-destructive hover:bg-destructive/10 transition-colors"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  {t('common.signOut', 'Logout')}
                </button>
              )}
              {(passphraseSwitch || PASSPHRASE_LOGIN_ENABLED) && (
                <>
                  <button
                    onClick={() => setShowLogin((s) => !s)}
                    className="mt-3 w-full text-[11px] text-muted-foreground hover:text-foreground transition-colors underline-offset-4 hover:underline"
                  >
                    {showLogin ? t('common.cancel') : t('tt.alreadyHavePassphrase')}
                  </button>

                  <AnimatePresence>
                    {showLogin && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        transition={{ duration: 0.2 }}
                        className="overflow-hidden mt-3 pt-3 border-t border-border/30"
                      >
                        <p className="text-[11px] text-muted-foreground mb-2">
                          {t('tt.switchAccountHint')}
                        </p>
                        <AuthForm compact initialMode="login" showModeSwitch={false} onSuccess={() => { setAccountOpen(false); setShowLogin(false); }} />
                      </motion.div>
                    )}
                  </AnimatePresence>
                </>
              )}

            </div>
          </motion.div>
        )}
      </AnimatePresence>
  );
}
