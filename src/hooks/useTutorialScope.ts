import { useLocation } from 'react-router-dom';
import { useAllEvents } from './useAllEvents';
import { EVENTS } from '@/config/events/registry';
import { eventSlugForThemePath } from '@/themes/theme-path';

/** One scope for admin editors and all tutorial readers. Empty means shared defaults. */
export function useTutorialScope() {
  const { pathname } = useLocation();
  const { data } = useAllEvents();
  return eventSlugForThemePath(pathname, data ?? EVENTS) ?? '';
}
