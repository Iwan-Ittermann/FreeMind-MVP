import { createContext, useContext, useMemo, useEffect, useState, useCallback, type ReactNode } from 'react';
import { useLocation } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { useAppSetting } from '@/hooks/useAppSettings';
import { useAllEvents } from '@/hooks/useAllEvents';
import { supabase } from '@/integrations/supabase/client';
import { EVENTS } from '@/config/events/registry';
import { resolveBackground, type TTBackgroundStyle } from '@/lib/graph-background';
import { resolveTheme } from './resolve';
import { eventSlugForThemePath } from './theme-path';
import type { ThemeName } from './types';

interface ThemeContextValue {
  theme: ThemeName;
  background: TTBackgroundStyle;
  hidePendingEdges: boolean;
  setHidePendingEdges: (v: boolean) => void;
}

const ThemeContext = createContext<ThemeContextValue>({
  theme: 'nebula',
  background: 'cosmos',
  hidePendingEdges: false,
  setHidePendingEdges: () => {},
});

const THEME_CLASSES = ['theme-classic', 'theme-city', 'theme-arcane', 'theme-signal', 'theme-nebula'];

export function FreeMindThemeProvider({ children }: { children: ReactNode }) {
  const { pathname } = useLocation();
  const { data: allEvents } = useAllEvents();
  const slug = eventSlugForThemePath(pathname, allEvents ?? EVENTS);
  const eventThemeKey = slug ? `${slug}_theme` : '';
  const eventBackgroundKey = slug ? `${slug}_background` : '';
  const { data: defaultThemeSetting } = useAppSetting('active_theme');
  const { data: defaultBackgroundSetting } = useAppSetting('active_background');
  const { data: eventThemeSetting } = useAppSetting(eventThemeKey);
  const { data: eventBackgroundSetting } = useAppSetting(eventBackgroundKey);
  const queryClient = useQueryClient();

  const [hidePendingEdges, setHidePendingEdgesState] = useState(() => {
    try { const v = localStorage.getItem('hidePendingEdges'); return v === null ? true : v === 'true'; } catch { return true; }
  });

  const setHidePendingEdges = useCallback((v: boolean) => {
    setHidePendingEdgesState(v);
    try { localStorage.setItem('hidePendingEdges', String(v)); } catch {}
  }, []);

  useEffect(() => {
    const keys = ['active_theme', 'active_background', eventThemeKey, eventBackgroundKey].filter(Boolean);
    const channel = supabase
      .channel(`theme-sync-${Date.now()}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'app_settings' }, () => {
        keys.forEach((key) => queryClient.refetchQueries({ queryKey: ['appSetting', key] }));
      })
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [queryClient, eventThemeKey, eventBackgroundKey]);

  const theme = resolveTheme(eventThemeSetting?.value, defaultThemeSetting?.value);
  const background = resolveBackground(eventBackgroundSetting?.value, defaultBackgroundSetting?.value);

  // Apply theme class to <body> so CSS variable overrides cascade through the whole page.
  useEffect(() => {
    const body = document.body;
    THEME_CLASSES.forEach((c) => body.classList.remove(c));
    body.classList.add(`theme-${theme}`);
    return () => { body.classList.remove(`theme-${theme}`); };
  }, [theme]);

  const value = useMemo<ThemeContextValue>(
    () => ({ theme, background, hidePendingEdges, setHidePendingEdges }),
    [theme, background, hidePendingEdges, setHidePendingEdges],
  );
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useFreeMindTheme(): ThemeName {
  return useContext(ThemeContext).theme;
}

export function useGraphBackground(): TTBackgroundStyle {
  return useContext(ThemeContext).background;
}

export function useHidePendingEdges() {
  const ctx = useContext(ThemeContext);
  return [ctx.hidePendingEdges, ctx.setHidePendingEdges] as const;
}
