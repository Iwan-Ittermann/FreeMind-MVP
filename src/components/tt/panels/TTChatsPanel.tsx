import { ArrowLeft } from 'lucide-react';
import { EmbeddedChatView } from '@/components/chat/EmbeddedChatView';
import { TTPanelSearch } from './TTPanelSearch';
import { cn } from '@/lib/utils';
import type { TTSideTabsProps } from './types';
import type { TTSideTabsController } from './useTTSideTabsController';

export function TTChatsPanel({ controller, hasOwnOpinion = false }: Pick<TTSideTabsProps, 'hasOwnOpinion'> & { controller: TTSideTabsController }) {
  const { t, activeChatOpinionId, activeAllChat, setActiveChatOpinionId, setActiveAllChat, chatScope, setChatScope, chatSearch, setChatSearch, filteredAllChats, filteredChats } = controller;
  return (
                <>
                  <div className="flex items-center justify-between px-4 py-3 border-b border-border/30">
                    {activeChatOpinionId || activeAllChat ? (
                      <button
                        onClick={() => {
                          setActiveChatOpinionId(null);
                          setActiveAllChat(null);
                        }}
                        className="flex items-center gap-1.5 text-sm font-medium text-foreground/80 hover:text-foreground transition-colors"
                        aria-label={t('common.back', 'Back')}
                      >
                        <ArrowLeft className="w-4 h-4" />
                        <span>{t('sidebar.myChats', 'Chats')}</span>
                      </button>
                    ) : (
                      <h2 className="text-sm font-semibold tracking-wide uppercase text-foreground/80">
                        {t('tt.chats')}
                      </h2>
                    )}
                  </div>

                  {activeAllChat ? (
                    <div className="flex-1 min-h-0 overflow-hidden">
                      <EmbeddedChatView
                        theirOpinionId={activeAllChat.opinionBId}
                        readOnly
                        sourceOpinionId={activeAllChat.opinionAId}
                      />
                    </div>
                  ) : activeChatOpinionId ? (
                    <div className="flex-1 min-h-0 overflow-hidden">
                      <EmbeddedChatView theirOpinionId={activeChatOpinionId} />
                    </div>
                  ) : (
                    <>
                      {/* Scope switch: my chats vs. all chats (read-only) */}
                      <div className="px-4 pt-2">
                        <div className="flex rounded-full bg-muted/60 p-0.5">
                          {(['mine', 'all'] as const).map((scope) => (
                            <button
                              key={scope}
                              onClick={() => setChatScope(scope)}
                              className={cn(
                                'flex-1 h-7 rounded-full text-[11px] font-semibold transition-colors',
                                chatScope === scope
                                  ? 'bg-primary text-primary-foreground shadow-md ring-1 ring-primary/40'
                                  : 'text-muted-foreground hover:text-foreground',
                              )}
                            >
                              {scope === 'mine'
                                ? t('tt.myChats', 'Meine Chats')
                                : t('tt.allChats', 'Alle Chats')}
                            </button>
                          ))}
                        </div>
                      </div>
                      <div className="px-4 py-2 border-b border-border/30">
                        <TTPanelSearch value={chatSearch} onChange={setChatSearch} placeholder={t('tt.searchChats', 'Chats suchen…')} />
                      </div>
                      <div className="flex-1 overflow-auto">
                        {chatScope === 'all' ? (
                          filteredAllChats.length === 0 ? (
                            <p className="text-sm text-muted-foreground p-4">
                              {t('tt.allChatsEmpty', 'Noch keine Gespräche.')}
                            </p>
                          ) : (
                            <ul className="divide-y divide-border/30">
                              {filteredAllChats.map((c) => (
                                <li key={c.id}>
                                  <button
                                    onClick={() => setActiveAllChat(c)}
                                    className="w-full text-left px-4 py-3 hover:bg-muted/40 transition-colors"
                                  >
                                    <div className="flex items-start gap-2">
                                      <div className="min-w-0 flex-1">
                                        <p className="text-sm font-medium text-foreground line-clamp-1">
                                          {c.opinionAText} ↔ {c.opinionBText}
                                        </p>
                                        {c.lastMessage && (
                                          <p className="text-xs text-muted-foreground mt-1 line-clamp-1">
                                            {c.lastMessage}
                                          </p>
                                        )}
                                      </div>
                                      <span className="shrink-0 text-[10px] px-1.5 py-0.5 rounded-full bg-muted text-muted-foreground tabular-nums">
                                        {c.messageCount}
                                      </span>
                                    </div>
                                  </button>
                                </li>
                              ))}
                            </ul>
                          )
                        ) : filteredChats.length === 0 ? (
                          <p className="text-sm text-muted-foreground p-4">{t('tt.chatsEmpty')}</p>
                        ) : (
                          <ul className="divide-y divide-border/30">
                            {filteredChats.map((c) => (
                              <li key={c.id}>
                                <button
                                  onClick={() => {
                                    if (!hasOwnOpinion) return;
                                    setActiveChatOpinionId(c.theirOpinionId);
                                  }}
                                  disabled={!hasOwnOpinion}
                                  className="w-full text-left px-4 py-3 hover:bg-muted/40 transition-colors"
                                >
                                  <div className="flex items-start gap-2">
                                    <div className="min-w-0 flex-1">
                                      <p className="text-sm font-medium text-foreground line-clamp-1">
                                        {c.opinionText}
                                      </p>
                                      {c.draft ? (
                                        <p className="text-xs text-primary mt-1 line-clamp-1">
                                          {t('tt.draft', 'Entwurf')}: {c.draft}
                                        </p>
                                      ) : c.lastMessage ? (
                                        <p className="text-xs text-muted-foreground mt-1 line-clamp-1">
                                          {c.lastMessage}
                                        </p>
                                      ) : null}
                                    </div>
                                    <div className="flex flex-col items-end gap-1 shrink-0">
                                      {!!c.unreadCount && c.unreadCount > 0 && (
                                        <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-destructive text-destructive-foreground text-[10px] font-bold flex items-center justify-center">
                                          {c.unreadCount > 99 ? '99+' : c.unreadCount}
                                        </span>
                                      )}
                                      {!c.started && (
                                        <span className="text-[9px] uppercase tracking-wider px-1.5 py-0.5 rounded-full bg-accent/15 text-accent whitespace-nowrap">
                                          {t('tt.notStarted', 'Noch nicht begonnen')}
                                        </span>
                                      )}
                                    </div>
                                  </div>
                                </button>
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                    </>
                  )}
                </>

                );
}
