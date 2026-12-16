import { Palette } from 'lucide-react';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useAppSetting, useUpdateAppSetting } from '@/hooks/useAppSettings';
import { isBackgroundStyle, resolveBackground, type TTBackgroundStyle } from '@/lib/graph-background';
import { isThemeName, resolveTheme } from '@/themes/resolve';
import { toast } from 'sonner';
import { useTranslation } from 'react-i18next';

const THEMES = [
  { value: 'classic', label: '🔵 Classic' },
  { value: 'city', label: '🏙️ City' },
  { value: 'arcane', label: '🏰 Arcane' },
  { value: 'signal', label: '📡 Signal & Noise' },
  { value: 'nebula', label: '🌌 Nebula' },
] as const;

const INHERIT = '__inherit__';

/** Shared event/default appearance editor; an empty event value means inherit. */
export function ThemePanel({ slug }: { slug?: string }) {
  const { t } = useTranslation();
  const themeKey = slug ? `${slug}_theme` : 'active_theme';
  const backgroundKey = slug ? `${slug}_background` : 'active_background';
  const { data: themeSetting, isLoading: themeLoading } = useAppSetting(themeKey);
  const { data: backgroundSetting, isLoading: backgroundLoading } = useAppSetting(backgroundKey);
  const updateSetting = useUpdateAppSetting();

  const currentTheme = slug
    ? isThemeName(themeSetting?.value) ? themeSetting.value : INHERIT
    : resolveTheme(undefined, themeSetting?.value);
  const currentBackground: TTBackgroundStyle | typeof INHERIT = slug
    ? isBackgroundStyle(backgroundSetting?.value) ? backgroundSetting.value : INHERIT
    : resolveBackground(undefined, backgroundSetting?.value);

  const save = (key: string, value: string) => {
    updateSetting.mutate(
      { key, value },
      {
        onSuccess: () => toast.success(t('admin.theme.updated')),
        onError: () => toast.error(t('admin.theme.updateFailed')),
      },
    );
  };

  const disabled = themeLoading || backgroundLoading || updateSetting.isPending;
  const idPrefix = slug ?? 'default';

  return (
    <div className="max-w-md">
      <div className="bg-card border border-border rounded-lg p-6">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
            <Palette className="w-5 h-5 text-primary" />
          </div>
          <div>
            <h3 className="font-semibold text-foreground">{t(slug ? 'admin.theme.eventTitle' : 'admin.theme.defaultTitle')}</h3>
            <p className="text-sm text-muted-foreground">
              {t(slug ? 'admin.theme.eventDescription' : 'admin.theme.defaultDescription')}
            </p>
          </div>
        </div>

        <div className="space-y-5">
          <div className="space-y-2">
            <Label htmlFor={`${idPrefix}-theme-select`} className="text-sm font-medium">
              {t('admin.theme.theme')}
            </Label>
            <Select
              value={currentTheme}
              onValueChange={(value) => save(themeKey, value === INHERIT ? '' : value)}
              disabled={disabled}
            >
              <SelectTrigger id={`${idPrefix}-theme-select`} className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {slug && <SelectItem value={INHERIT}>{t('admin.theme.inherit')}</SelectItem>}
                {THEMES.map((theme) => (
                  <SelectItem key={theme.value} value={theme.value}>
                    {theme.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor={`${idPrefix}-background-select`} className="text-sm font-medium">
              {t('admin.theme.background')}
            </Label>
            <Select
              value={currentBackground}
              onValueChange={(value) => save(backgroundKey, value === INHERIT ? '' : value)}
              disabled={disabled}
            >
              <SelectTrigger id={`${idPrefix}-background-select`} className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {slug && <SelectItem value={INHERIT}>{t('admin.theme.inherit')}</SelectItem>}
                <SelectItem value="eye">{t('admin.theme.eye')}</SelectItem>
                <SelectItem value="cosmos">{t('admin.theme.cosmos')}</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      </div>
    </div>
  );
}
