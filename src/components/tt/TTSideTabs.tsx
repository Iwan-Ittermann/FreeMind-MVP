import { forwardRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { List, MessagesSquare, CircleDot } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useTTSideTabsController } from './panels/useTTSideTabsController';
import { TTOpinionsPanel } from './panels/TTOpinionsPanel';
import { TTChatsPanel } from './panels/TTChatsPanel';
import { TTStreamPanel } from './panels/TTStreamPanel';
import type { TTSideTabsHandle, TTSideTabsProps, TTTab } from './panels/types';
export type { TTSideTabsHandle } from './panels/types';

const SPRING = { type: 'spring' as const, stiffness: 320, damping: 30 };

// The graph stays mounted behind the overlays; only the active panel is displayed.
export const TTSideTabs = forwardRef<TTSideTabsHandle, TTSideTabsProps>(
  function TTSideTabs(props, ref) {
    const { hasOwnOpinion = false, onPanelOpen, unreadCount = 0 } = props;
    const controller = useTTSideTabsController(props, ref);
    const { t, tab, setTab, readOnly, setChatScope, setActiveAllChat, setActiveChatOpinionId } = controller;

    const tabButton = (
      key: TTTab,
      label: string,
      Icon: typeof List,
      opts?: { disabled?: boolean; badge?: number; helpKey?: string },
    ) => {
      const active = tab === key;
      return (
        <button
          onClick={() => {
            if (opts?.disabled) return;
            // Tapping the chats tab (usually triggered by an unread badge) always
            // lands on the "my chats" list — never on the read-only all-chats
            // view and never inside a chat that is already open.
            if (key === 'chats') {
               setChatScope(readOnly || !hasOwnOpinion ? 'all' : 'mine');
              setActiveAllChat(null);
              setActiveChatOpinionId(null);
            }
            setTab(key);
            if (key !== 'graph') onPanelOpen?.();
          }}


          disabled={opts?.disabled}
          data-tt-help={opts?.helpKey}
          aria-label={label}
          aria-selected={active}
          role="tab"
          title={opts?.disabled ? t('chat.submitOpinionRequired') : label}
          className={`relative flex-1 h-full flex flex-col items-center justify-center gap-0.5 transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${
            active ? 'text-primary' : 'text-foreground/70 hover:text-foreground'
          }`}
        >
          <Icon className="w-[18px] h-[18px]" />
          <span className="text-[10px] font-semibold uppercase tracking-[0.14em] leading-none">
            {label}
          </span>
          {!!opts?.badge && opts.badge > 0 && (
            <span className="absolute top-1 right-[calc(50%-20px)] min-w-[16px] h-4 rounded-full bg-destructive text-destructive-foreground text-[9px] font-bold flex items-center justify-center px-1">
              {opts.badge > 99 ? '99+' : opts.badge}
            </span>
          )}
          {active && (
            <span className="absolute bottom-0 left-1/2 -translate-x-1/2 w-8 h-[2px] rounded-full bg-primary" />
          )}
        </button>
      );
    };

    return (
      <>
        {/* Full-surface tab panels — between header row and tab bar */}
        <AnimatePresence>
          {tab !== 'graph' && (
            <motion.div
              key={tab}
              data-tt-tab-panel={tab}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 16 }}
              transition={SPRING}
              className={cn(
                'absolute top-7 bottom-[81px] inset-x-0 z-30 border-y border-border/30 overflow-hidden flex flex-col',
                tab === 'stream' ? 'stream-cosmic bg-background' : 'bg-background/95 backdrop-blur-xl',
              )}
            >
              {tab === 'opinions' && <TTOpinionsPanel {...props} controller={controller} />}
              {tab === 'stream' && <TTStreamPanel {...props} controller={controller} />}
              {tab === 'chats' && <TTChatsPanel {...props} controller={controller} />}
            </motion.div>
          )}
        </AnimatePresence>


        {/* Three primary tabs; secondary destinations live in the settings menu. */}
        <div
          role="tablist"
          data-active-tab={tab}
          className="absolute bottom-0 inset-x-0 z-40 h-12 flex items-stretch border-t border-border/30 bg-background/90 backdrop-blur-md"
        >
          {tabButton('opinions', t('tt.opinions'), List, { helpKey: 'opinions-tab' })}
          {tabButton('graph', t('tt.graphTab', 'Kreis'), CircleDot)}
          {tabButton('chats', t('tt.chats'), MessagesSquare, {
            badge: unreadCount,
            helpKey: 'chats-tab',
          })}
        </div>
      </>
    );
  },
);
