// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { TTCenterCTA } from './TTCenterCTA';
const mocks = vi.hoisted(() => ({ join: vi.fn(), rpc: vi.fn(), verified: vi.fn(), error: vi.fn() }));
vi.mock('@/lib/event-join', () => ({ joinEvent: mocks.join }));
vi.mock('@/hooks/useAuth', () => ({ useAuth: () => ({ user: null }) }));
vi.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }));
vi.mock('@tanstack/react-query', () => ({ useQueryClient: () => ({ invalidateQueries: vi.fn() }) }));
vi.mock('@/integrations/supabase/client', () => ({ supabase: { rpc: mocks.rpc } }));
vi.mock('@/hooks/useClientIP', () => ({ getClientIP: async () => '127.0.0.1' }));
vi.mock('@/lib/verification', () => ({ requireVerified: mocks.verified }));
vi.mock('@/lib/demo-session', () => ({ isDemoSession: () => false }));
vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: mocks.error } }));
beforeEach(() => { vi.clearAllMocks(); mocks.rpc.mockResolvedValue({ data: 'opinion', error: null }); });
afterEach(cleanup);
async function submit() {
 render(<TTCenterCTA topicId="topic" topicTitle="Question" joinSlug="play" disableNotificationPrompt />);
 fireEvent.click(screen.getByRole('button', { name: 'tt.opinionPlaceholder' }));
 await screen.findByRole('textbox');
 fireEvent.change(screen.getByRole('textbox'), { target: { value: 'An opinion with enough text' } });
 fireEvent.click(screen.getByRole('button', { name: 'tt.post' }));
}
it('joins the current event before writing, without generic auth signup', async () => {
 mocks.join.mockResolvedValue({ status: 'ok' }); await submit();
 await waitFor(() => expect(mocks.rpc).toHaveBeenCalledWith('submit_opinion', { _topic_id: 'topic', _text: 'An opinion with enough text', _ip_address: '127.0.0.1' }));
 expect(mocks.join).toHaveBeenCalledWith('play', 'de');
 expect(mocks.join.mock.invocationCallOrder[0]).toBeLessThan(mocks.rpc.mock.invocationCallOrder[0]);
 expect(mocks.verified).not.toHaveBeenCalled();
});
it('keeps the text and never submits when the server says the event is closed', async () => {
 mocks.join.mockResolvedValue({ status: 'closed' }); await submit();
 await waitFor(() => expect(mocks.error).toHaveBeenCalledWith('eventJoin.closed'));
 expect(mocks.rpc).not.toHaveBeenCalled();
 expect((screen.getByRole('textbox') as HTMLTextAreaElement).value).toBe('An opinion with enough text');
});
