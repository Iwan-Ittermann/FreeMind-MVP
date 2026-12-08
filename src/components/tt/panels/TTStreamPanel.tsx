import { StreamCosmicView } from '../StreamCosmicView';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import type { TTSideTabsProps } from './types';
import type { TTSideTabsController } from './useTTSideTabsController';

export function TTStreamPanel({ controller, opinions = [] }: Pick<TTSideTabsProps, 'opinions'> & { controller: TTSideTabsController }) {
  const { t, stream, formatCountdown, selectedStreamEntry, upcomingStreamEntries, setSelectedStreamIndex, opinionTextById } = controller;
  return (
                <>
                  <div className="flex items-center justify-between px-4 py-3 border-b border-border/30">
                    <h2 className="text-sm font-semibold tracking-wide uppercase text-foreground/80">
                      {t('tt.streamTab', 'Stream')}
                    </h2>
                    {stream.n > 0 && (
                      <span className="text-[11px] text-muted-foreground tabular-nums">
                        {t('tt.streamNextIn', 'Nächster in')} {formatCountdown(stream.countdownMs)}
                      </span>
                    )}
                  </div>

                  {stream.n === 0 ? (
                    <p className="text-sm text-muted-foreground p-4">
                      {t('tt.streamEmpty', 'Noch keine Gespräche für den Stream.')}
                    </p>
                  ) : (
                    <div className="flex-1 min-h-0 overflow-auto">
                      {selectedStreamEntry && (
                        <StreamCosmicView
                          entry={selectedStreamEntry}
                          opinions={opinions}
                          chats={stream.chatsFor(selectedStreamEntry.nodeId)}
                          bestChat={stream.bestChatFor(selectedStreamEntry.nodeId)}
                        />
                      )}

                      {upcomingStreamEntries.length > 0 && (
                        <div className="border-t border-border/40 px-4 py-4">
                          <div className="mb-2 text-[10px] font-semibold uppercase text-primary">
                            {t('tt.streamPreview', 'Als Nächstes')}
                          </div>
                          <ul className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                            {upcomingStreamEntries.map((entry, index) => (
                              <li key={entry.index}>
                                <Button
                                  variant="outline"
                                  onClick={() => setSelectedStreamIndex(entry.index)}
                                  className={cn(
                                    'h-full min-h-20 w-full items-start justify-start rounded-md px-3 py-2 text-left',
                                    selectedStreamEntry?.index === entry.index && 'border-secondary bg-secondary/10',
                                  )}
                                >
                                  <span className="min-w-0 whitespace-normal">
                                    <span className="mb-1 block text-[9px] font-semibold uppercase text-muted-foreground">
                                      {t('tt.streamPreviewItem', 'Danach {{number}}', { number: index + 1 })}
                                    </span>
                                    <span className="font-stream-editorial line-clamp-3 text-base leading-tight text-foreground">
                                      {opinionTextById.get(entry.nodeId) ?? ''}
                                    </span>
                                  </span>
                                </Button>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {stream.entries.filter((e) => e.index < stream.currentIndex).length > 0 && (
                        <div className="border-t border-border/40 px-4 py-4">
                          <div className="mb-2 text-[10px] font-semibold uppercase text-muted-foreground">
                            {t('tt.streamHistory', 'Verlauf')}
                          </div>
                          <ul className="flex gap-2 overflow-x-auto pb-1">
                            {stream.entries
                              .filter((e) => e.index < stream.currentIndex)
                              .map((e) => {
                                return (
                                  <li key={e.index} className="shrink-0">
                                    <button
                                      onClick={() => setSelectedStreamIndex(e.index)}
                                      className={cn(
                                        'w-48 rounded-md border px-3 py-2 text-left transition-colors',
                                        selectedStreamEntry?.index === e.index
                                          ? 'border-secondary bg-secondary/10'
                                          : 'border-border/60 hover:border-primary/60',
                                      )}
                                    >
                                      <p className="font-stream-editorial line-clamp-2 text-base leading-tight text-foreground">
                                        {opinionTextById.get(e.nodeId) ?? ''}
                                      </p>
                                    </button>
                                  </li>
                                );
                              })}
                          </ul>
                        </div>
                      )}
                    </div>
                  )}
                </>
                );
}
