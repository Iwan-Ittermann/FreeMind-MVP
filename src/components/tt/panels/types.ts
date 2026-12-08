import type { Opinion } from '@/types/graph';
import type { TTChatItem } from '@/hooks/useTTChats';

export interface TTSideTabsHandle {
  openChat: (opinionId: string) => void;
  /** Open any public chat read-only in the chat panel (replaces floating windows). */
  openReadOnlyChat: (opinionAId: string, opinionBId: string) => void;
  openPanel: (panel: 'opinions' | 'stream' | 'chats') => void;
}


export type TTTab = 'opinions' | 'graph' | 'stream' | 'chats';
export type ChatScope = 'mine' | 'all';
export type OpinionSort = 'difference' | 'new' | 'score';

export interface TTChatListItem extends TTChatItem {
  unreadCount?: number;
}


export interface TTSideTabsProps {
  opinions?: Opinion[];
  chats?: TTChatListItem[];
  topicId: string;
  hasOwnOpinion?: boolean;
  myOpinionId?: string | null;
  /** Directed bridging points per opinion. */
  nodePoints?: Map<string, number>;
  onOpinionTap?: (opinionId: string) => void;
  unreadCount?: number;
  onActiveChatChange?: (theirOpinionId: string | null) => void;
  /** Fired when the user opens the opinion or chat list (used to close the tour). */
  onPanelOpen?: () => void;
  onStreamActiveChange?: (active: boolean) => void;
  onGraphActiveChange?: (active: boolean) => void;
}

