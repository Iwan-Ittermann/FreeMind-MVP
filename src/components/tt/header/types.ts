export interface TTNotification {
  id: string;
  type: 'opinion' | 'chat_request' | 'message' | 'request_accepted';
  title: string;
  body?: string;
  unread?: boolean;
  topicId?: string;
}

export interface TTHeaderProps {
  topicTitle: string;
  swipeMode?: boolean;
  notifications?: TTNotification[];
  onMarkAllRead?: () => void;
  onRestartTour?: () => void;
  onOpenHelp?: () => void;
  activeTopicId?: string;
  /** Show a "delete my opinion" action (playground discussions only). */
  onDeleteOpinion?: () => Promise<void> | void;
  /** Show the silent passphrase and allow switching account via passphrase. */
  passphraseSwitch?: boolean;
  onOpenStream?: () => void;
  /** Pre-event: hide daily mail and push options. */
  hideEventChannels?: boolean;
}


