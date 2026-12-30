import { type ProfileThemeId } from './Types';

export const VALID_PROFILE_THEMES: ProfileThemeId[] = [
  'malachite',
  'startups',
  'travel',
  'stories',
  'fantasies',
];

export const DEFAULT_NICK = '✨ Мечтатель';

export function parseProfileNick(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const clean = raw.trim().slice(0, 32);
  return clean ? clean : null;
}

export function resolveUserNick(nick?: string | null): string {
  if (typeof nick === 'string' && nick.trim()) {
    return nick.trim().slice(0, 32);
  }
  return DEFAULT_NICK;
}
