// @vitest-environment jsdom
import { createRef } from 'react';
import { act, cleanup, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { TTSideTabsHandle, TTSideTabsProps } from './types';
import { useTTSideTabsController } from './useTTSideTabsController';

vi.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }));
vi.mock('@/contexts/ReadOnlyContext', () => ({ useReadOnlyTopic: () => false }));
vi.mock('@/hooks/useTTChats', () => ({ useMyOpinionRatings: () => ({ data: new Map([['a', 2], ['b', 10]]) }) }));
vi.mock('@/hooks/useAllTopicChats', () => ({ useAllTopicChats: () => ({ data: [] }) }));
vi.mock('@/hooks/useStreamFocus', () => ({ useStreamFocus: () => ({ current: null, entries: [], currentIndex: 0 }) }));
afterEach(cleanup);

const props: TTSideTabsProps = {
  topicId: 'topic', hasOwnOpinion: true, myOpinionId: 'own',
  opinions: [{ id: 'own', text: 'Own opinion' }, { id: 'a', text: 'Solar power' }, { id: 'b', text: 'Wind power' }],
};

describe('side tab controller regressions', () => {
  it('keeps search and expanded opinion when switching away and returning', () => {
    const ref = createRef<TTSideTabsHandle>();
    const { result } = renderHook(() => useTTSideTabsController(props, ref));
    act(() => { result.current.setOpinionSearch('solar'); result.current.setExpandedOpinionId('a'); });
    act(() => { ref.current?.openPanel('chats'); });
    act(() => { ref.current?.openPanel('opinions'); });
    expect(result.current.opinionSearch).toBe('solar');
    expect(result.current.expandedOpinionId).toBe('a');
    expect(result.current.visibleOpinions.map(o => o.id)).toEqual(['a']);
  });

  it('keeps descending opinion difference and excludes the own opinion', () => {
    const { result } = renderHook(() => useTTSideTabsController(props, null));
    expect(result.current.visibleOpinions.map(o => o.id)).toEqual(['b', 'a']);
  });

  it('opens a personal chat via the existing imperative contract and reports its node', () => {
    const ref = createRef<TTSideTabsHandle>();
    const onActiveChatChange = vi.fn();
    const { result } = renderHook(() => useTTSideTabsController({ ...props, onActiveChatChange }, ref));
    act(() => { ref.current?.openChat('b'); });
    expect(result.current.chatScope).toBe('mine');
    expect(result.current.activeChatOpinionId).toBe('b');
    expect(onActiveChatChange).toHaveBeenLastCalledWith('b');
    act(() => { result.current.setTab('graph'); });
    expect(onActiveChatChange).toHaveBeenLastCalledWith(null);
  });

  it('keeps visitors without an opinion in the public chat list', () => {
    const ref = createRef<TTSideTabsHandle>();
    const { result } = renderHook(() => useTTSideTabsController({ ...props, hasOwnOpinion: false }, ref));
    act(() => { ref.current?.openChat('b'); });
    expect(result.current.activeChatOpinionId).toBeNull();
    act(() => { ref.current?.openPanel('chats'); });
    expect(result.current.chatScope).toBe('all');
  });
});
