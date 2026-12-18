// @vitest-environment jsdom
import { beforeEach, afterEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, useNavigate } from 'react-router-dom';
import { FreeMindThemeProvider, useVisitorTheme } from './ThemeContext';
vi.mock('@/hooks/useAllEvents', () => ({ useAllEvents: () => ({ data: [{ slug: 'alpha' }, { slug: 'beta' }] }) }));
vi.mock('@/hooks/useAppSettings', () => ({ useAppSetting: (key: string) => ({ data: { value: key === 'beta_theme' ? 'gradient' : key === 'active_theme' ? 'nebula' : '' } }) }));
vi.mock('@tanstack/react-query', () => ({ useQueryClient: () => ({ refetchQueries: vi.fn() }) }));
vi.mock('@/integrations/supabase/client', () => ({ supabase: { channel: () => ({ on: () => ({ subscribe: () => ({}) }) }), removeChannel: vi.fn() } }));
function Controls() {
  const [theme, setTheme] = useVisitorTheme(); const navigate = useNavigate();
  return <><output>{theme}</output><button onClick={() => setTheme('signal')}>Signal</button><button onClick={() => navigate('/beta/go')}>Beta</button><button onClick={() => navigate('/alpha/go')}>Alpha</button></>;
}
beforeEach(() => localStorage.clear()); afterEach(cleanup);
it('preselects the event default and remembers distinct choices for each event', () => {
  render(<MemoryRouter initialEntries={['/alpha/go']}><FreeMindThemeProvider><Controls /></FreeMindThemeProvider></MemoryRouter>);
  expect(screen.getByRole('status').textContent).toBe('nebula');
  fireEvent.click(screen.getByText('Signal')); expect(screen.getByRole('status').textContent).toBe('signal');
  fireEvent.click(screen.getByText('Beta')); expect(screen.getByRole('status').textContent).toBe('gradient');
  fireEvent.click(screen.getByText('Alpha')); expect(screen.getByRole('status').textContent).toBe('signal');
  expect(JSON.parse(localStorage.getItem('event-themes')!)).toEqual({ alpha: 'signal' });
});
