import { ArrowUpDown, ChevronLeft, MessageSquare } from 'lucide-react';
import { OpinionStanceBar } from '../OpinionStanceBar';
import { TTPanelSearch } from './TTPanelSearch';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import type { TTSideTabsProps } from './types';
import type { TTSideTabsController } from './useTTSideTabsController';

export function TTOpinionsPanel({ controller, topicId, myOpinionId = null, hasOwnOpinion = false }: Pick<TTSideTabsProps, 'topicId' | 'myOpinionId' | 'hasOwnOpinion'> & { controller: TTSideTabsController }) {
  const { t, setOpinionSort, opinionSort, sortLabel, opinionSearch, setOpinionSearch, visibleOpinions, myRatings, startedOpinionIds, expandedOpinionId, setExpandedOpinionId, readOnly, setTab, setActiveChatOpinionId } = controller;
  return (
                <>
                  <div className="px-4 py-2.5 border-b border-border/30 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <h2 className="text-sm font-semibold tracking-wide uppercase text-foreground/80">
                        {t('tt.opinions')}
                      </h2>
                      <button
                        onClick={() =>
                          setOpinionSort((s) =>
                            s === 'difference' ? 'new' : s === 'new' ? 'score' : 'difference',
                          )
                        }
                        className="flex items-center gap-1 text-[11px] text-muted-foreground hover:text-foreground transition-colors"
                      >
                        <ArrowUpDown className="w-3 h-3" />
                        {sortLabel[opinionSort]}
                      </button>
                    </div>
                    <TTPanelSearch value={opinionSearch} onChange={setOpinionSearch} placeholder={t('sidebar.searchOpinions', 'Suchen…')} />
                  </div>
                  <div className="flex-1 overflow-auto">
                    {visibleOpinions.length === 0 ? (
                      <p className="text-sm text-muted-foreground p-4">{t('tt.opinionsEmpty')}</p>
                    ) : (
                      <ul className="divide-y divide-border/30">
                        {visibleOpinions.map((op) => {
                          const rating = myRatings?.get(op.id);
                          const rated = rating != null;
                          
                          const started = startedOpinionIds.has(op.id);
                          return (
                            <li key={op.id} className="px-4 py-3">
                              <div className="flex items-start gap-2">
                                <button
                                  onClick={() =>
                                    setExpandedOpinionId((cur) => (cur === op.id ? null : op.id))
                                  }
                                  className="min-w-0 flex-1 text-left"
                                >
                                  <p
                                    className={cn(
                                      'text-sm text-foreground leading-snug',
                                      expandedOpinionId === op.id ? '' : 'line-clamp-1',
                                    )}
                                  >
                                    {op.text}
                                  </p>
                                </button>
                                <button
                                  onClick={() =>
                                    setExpandedOpinionId((cur) => (cur === op.id ? null : op.id))
                                  }
                                  className="shrink-0 p-1 text-muted-foreground hover:text-foreground"
                                  aria-label={t('tt.expandOpinion', 'Meinung anzeigen')}
                                >
                                  <ChevronLeft
                                    className={cn(
                                      'h-3.5 w-3.5 transition-transform',
                                      expandedOpinionId === op.id && '-rotate-90',
                                    )}
                                  />
                                </button>
                              </div>
                              {op.id !== myOpinionId && (
                                <div className="mt-1.5 flex items-start gap-2">
                                  <div className="min-w-0 flex-1 max-w-[240px]">
                                    <OpinionStanceBar
                                      topicId={topicId}
                                      myOpinionId={myOpinionId}
                                      targetOpinionId={op.id}
                                      readOnly={readOnly}
                                    />
                                  </div>
                                  {rated && (
                                    <Button
                                      size="sm"
                                      variant={started ? 'default' : 'outline'}
                                      className="ml-auto h-7 rounded-full text-[11px] px-3"
                                      disabled={!hasOwnOpinion}
                                      onClick={() => {
                                        setTab('chats');
                                        setActiveChatOpinionId(op.id);
                                      }}
                                    >
                                      <MessageSquare className="w-3 h-3 mr-1" />
                                      {started
                                        ? t('tt.openChat', 'Chat öffnen')
                                        : t('tt.startChat', 'Chat starten')}
                                    </Button>
                                  )}
                                </div>
                              )}
                            </li>
                          );
                        })}
                      </ul>
                    )}
                  </div>
                </>
                );
}
