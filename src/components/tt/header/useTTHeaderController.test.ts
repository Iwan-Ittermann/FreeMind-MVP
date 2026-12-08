// @vitest-environment jsdom
import { act, cleanup, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useTTHeaderController } from './useTTHeaderController';
import { getGlobalFilters, getPrefs } from '@/lib/tt-notification-prefs';

vi.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }));
vi.mock('@/hooks/useAuth', () => ({ useAuth: () => ({ user: null }) }));
vi.mock('@/integrations/supabase/client', () => ({ supabase: { rpc: vi.fn(), auth: { signOut: vi.fn() } } }));
vi.mock('@/hooks/useArrowModePref', () => ({ useArrowModePref: () => ({ arrowMode: false, setArrowMode: vi.fn() }) }));
vi.mock('@/hooks/useBackgroundPref', () => ({ useBackgroundPref: () => ({ bgStyle: 'cosmos', setBgStyle: vi.fn() }) }));
vi.mock('@/hooks/useStreamSpiralPref', () => ({ useStreamSpiralPref: () => ({ showStreamSpiral: false, toggleStreamSpiral: vi.fn() }) }));
vi.mock('@/components/tt/TTDemoAccessPanel', () => ({ clearDemoAccess: vi.fn() }));
vi.mock('@/contexts/DiscussionPresentationContext', () => ({ useWediumPresentation: () => false }));
vi.mock('@/lib/web-push', () => ({ getPushStatus: async () => 'unsupported', subscribeToPush: vi.fn(), unsubscribeFromPush: vi.fn(), syncPushFilters: vi.fn() }));
beforeEach(() => localStorage.clear());
afterEach(cleanup);

describe('header controller regressions', () => {
  it('still opens login from the shared event', () => {
    const { result } = renderHook(() => useTTHeaderController({ topicTitle: 'Topic' }));
    act(() => { window.dispatchEvent(new Event('tt:open-login')); });
    expect(result.current.accountOpen).toBe(true);
    expect(result.current.showLogin).toBe(true);
  });

  it('persists notification filters independently of topic subscription', () => {
    const { result } = renderHook(() => useTTHeaderController({ topicTitle: 'Topic', activeTopicId: 'topic' }));
    act(() => { result.current.toggleFilter('newMessage'); });
    expect(getGlobalFilters().newMessage).toBe(false);
    expect(getPrefs('topic')?.enabled).toBe(false);
    act(() => { result.current.toggleSubscribeHere(); });
    expect(getPrefs('topic')?.enabled).toBe(true);
    expect(result.current.subscribedHere).toBe(true);
    expect(getGlobalFilters().newMessage).toBe(false);
  });

  it('recomputes unread state when notifications update without resetting menus', () => {
    const { result, rerender } = renderHook(({ unread }) => useTTHeaderController({ topicTitle: 'Topic', notifications: [{ id: 'n', title: 'Reply', type: 'message', unread }] }), { initialProps: { unread: false } });
    act(() => { result.current.setBellOpen(true); });
    rerender({ unread: true });
    expect(result.current.hasUnread).toBe(true);
    expect(result.current.bellOpen).toBe(true);
  });
});
