import {
  type CategoryId,
  type NickDisplayMode,
  type ProfileNicks,
  type ProfileThemeId,
} from './Types';

export const VALID_PROFILE_THEMES: ProfileThemeId[] = [
  'malachite',
  'startups',
  'travel',
  'stories',
  'fantasies',
];

export const DEFAULT_THEME_NICKS: Record<ProfileThemeId, string> = {
  malachite: '✨ Мечтатель',
  startups: '🚀 Новатор',
  travel: '🧭 Путник',
  stories: '✒️ Писатель',
  fantasies: '🌶️ Фантазёр',
};

export const CATEGORY_TO_THEME: Record<CategoryId, ProfileThemeId> = {
  startups: 'startups',
  travel: 'travel',
  stories: 'stories',
  fantasies: 'fantasies',
};

export function parseNickDisplayMode(raw: unknown): NickDisplayMode {
  return raw === 'theme' ? 'theme' : 'category';
}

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

export function getNickForTheme(
  nicks: ProfileNicks | null | undefined,
  theme: ProfileThemeId
): string {
  const custom = nicks?.[theme];
  if (typeof custom === 'string' && custom.trim()) {
    return custom.trim();
  }
  return DEFAULT_THEME_NICKS[theme];
}

export function getProfileDisplayNick(
  nicks: ProfileNicks | null | undefined,
  theme: ProfileThemeId
): string {
  return getNickForTheme(nicks, theme);
}

export function resolveUserDisplayNick(params: {
  nicks?: ProfileNicks | null;
  nickMode?: NickDisplayMode | null;
  ownerTheme?: ProfileThemeId | null;
  category?: CategoryId | null;
  isDirect?: boolean;
}): string {
  const mode = parseNickDisplayMode(params.nickMode);
  const activeTheme: ProfileThemeId = params.ownerTheme || 'malachite';

  if (mode === 'theme') {
    return getNickForTheme(params.nicks, activeTheme);
  }

  if (params.isDirect || !params.category) {
    return getNickForTheme(params.nicks, 'malachite');
  }

  const targetTheme = CATEGORY_TO_THEME[params.category] || 'malachite';
  return getNickForTheme(params.nicks, targetTheme);
}

export function resolvePublicNick(params: {
  nicks?: ProfileNicks | null;
  nickMode?: NickDisplayMode | null;
  ownerTheme?: ProfileThemeId | null;
  category?: CategoryId | null;
  isDirect?: boolean;
}): string {
  return resolveUserDisplayNick(params);
}
