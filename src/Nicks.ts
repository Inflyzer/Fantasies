import { type CategoryId, type NickDisplayMode, type ProfileNicks, type ProfileThemeId } from './Types';

export const DEFAULT_THEME_NICKS: Record<ProfileThemeId, string> = {
  malachite: '✨ Мечтатель',
  startups: '🚀 Новатор',
  travel: '🧭 Путник',
  stories: '✒️ Писатель',
  fantasies: '🌶️ Фантазёр',
};

export const VALID_PROFILE_THEMES: ProfileThemeId[] = [
  'malachite',
  'startups',
  'travel',
  'stories',
  'fantasies',
];

export function parseProfileNicks(raw: unknown): ProfileNicks {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const out: ProfileNicks = {};
  for (const key of VALID_PROFILE_THEMES) {
    const val = (raw as Record<string, unknown>)[key];
    if (typeof val === 'string' && val.trim()) {
      out[key] = val.trim().slice(0, 32);
    }
  }
  return out;
}

export function parseNickDisplayMode(raw: unknown): NickDisplayMode {
  return raw === 'theme' ? 'theme' : 'category';
}

export function getNickForTheme(
  nicks: ProfileNicks | undefined | null,
  theme: ProfileThemeId
): string {
  const custom = nicks?.[theme]?.trim();
  return custom || DEFAULT_THEME_NICKS[theme];
}

export function resolvePublicNick(params: {
  nicks?: ProfileNicks | null;
  nickMode?: NickDisplayMode | null;
  ownerTheme?: ProfileThemeId | null;
  scope?: 'profile' | 'direct' | 'category';
  category?: CategoryId;
  explicitTheme?: ProfileThemeId;
}): string {
  const nicks = params.nicks || {};
  const mode: NickDisplayMode = params.nickMode === 'theme' ? 'theme' : 'category';
  const activeTheme: ProfileThemeId = params.ownerTheme || 'malachite';

  if (params.explicitTheme) {
    return getNickForTheme(nicks, params.explicitTheme);
  }

  if (mode === 'theme') {
    return getNickForTheme(nicks, activeTheme);
  }

  if (params.scope === 'category' && params.category) {
    return getNickForTheme(nicks, params.category);
  }

  return getNickForTheme(nicks, 'malachite');
}
