import { supabase } from './Client';
import {
  type NickDisplayMode,
  type ProfileBios,
  type ProfileNicks,
  type ProfileThemeId,
  type UserGender,
  type UserPhoto,
} from './Types';
import {
  VALID_PROFILE_THEMES,
  parseNickDisplayMode,
  parseProfileNicks,
} from './Nicks';
import { readCache, writeCache } from './Cache';

export interface CachedProfileData {
  photos: UserPhoto[];
  avatarUrl: string | null;
  login: string | null;
  city: string | null;
  gender: UserGender | null;
  birthDate: string | null;
  lastSeenAt: string | null;
  bios: ProfileBios;
  nicks: ProfileNicks;
  nickMode: NickDisplayMode;
  ownerTheme: ProfileThemeId;
}

export function getProfileCacheKey(author: string): string {
  return `profile::${author.trim().toLowerCase()}`;
}

export function readProfileCache(author: string): CachedProfileData | null {
  return readCache<CachedProfileData>(getProfileCacheKey(author));
}

export function writeProfileCache(author: string, data: CachedProfileData): void {
  writeCache(getProfileCacheKey(author), data);
}

export function parseGender(raw: unknown): UserGender | null {
  return raw === 'male' || raw === 'female' ? raw : null;
}

export function parseBirthDate(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const clean = raw.trim();
  return /^\d{4}-\d{2}-\d{2}$/.test(clean) ? clean : null;
}

export function parseLogin(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const clean = raw.trim();
  return clean ? clean : null;
}

export function parseThemeId(raw: unknown): ProfileThemeId | null {
  return typeof raw === 'string' && VALID_PROFILE_THEMES.includes(raw as ProfileThemeId)
    ? (raw as ProfileThemeId)
    : null;
}

export function parseBios(raw: unknown): ProfileBios {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const out: ProfileBios = {};
  for (const key of VALID_PROFILE_THEMES) {
    const val = (raw as Record<string, unknown>)[key];
    if (typeof val === 'string' && val.trim()) {
      out[key] = val.trim().slice(0, 1000);
    }
  }
  return out;
}

export async function fetchProfileBundle(
  profileAuthor: string,
  fallbackPhotos: UserPhoto[] = []
): Promise<CachedProfileData> {
  const [photosRes, avatarRes] = await Promise.all([
    supabase
      .from('user_photos')
      .select('id, author, url, storage_path, sort_order, created_at')
      .ilike('author', profileAuthor)
      .order('sort_order', { ascending: true })
      .order('created_at', { ascending: false }),
    supabase
      .from('user_avatars')
      .select('url, login, city, gender, birth_date, last_seen_at, bios, nicks, nick_mode, profile_theme')
      .ilike('author', profileAuthor)
      .maybeSingle(),
  ]);

  const photos =
    !photosRes.error && photosRes.data
      ? photosRes.data.map((row: any) => ({ ...row, sort_order: row.sort_order ?? 0 }))
      : fallbackPhotos;

  return {
    photos,
    avatarUrl: avatarRes.data?.url || null,
    login: parseLogin(avatarRes.data?.login),
    city: avatarRes.data?.city || null,
    gender: parseGender(avatarRes.data?.gender),
    birthDate: parseBirthDate(avatarRes.data?.birth_date),
    lastSeenAt: avatarRes.data?.last_seen_at || null,
    bios: parseBios(avatarRes.data?.bios),
    nicks: parseProfileNicks(avatarRes.data?.nicks),
    nickMode: parseNickDisplayMode(avatarRes.data?.nick_mode),
    ownerTheme: parseThemeId(avatarRes.data?.profile_theme) || 'malachite',
  };
}

export async function saveProfileRow(params: {
  author: string;
  avatarUrl: string | null;
  login?: string | null;
  city: string | null;
  gender: UserGender | null;
  birthDate: string | null;
  bios: ProfileBios;
  nicks: ProfileNicks;
  nickMode: NickDisplayMode;
  ownerTheme: ProfileThemeId;
}) {
  const nowIso = new Date().toISOString();
  const payload: Record<string, any> = {
    author: params.author,
    url: params.avatarUrl || '',
    city: params.city || null,
    gender: params.gender || null,
    birth_date: params.birthDate || null,
    bios: params.bios,
    nicks: params.nicks,
    nick_mode: params.nickMode,
    profile_theme: params.ownerTheme,
    last_seen_at: nowIso,
    updated_at: nowIso,
  };

  if (params.login !== undefined) {
    payload.login = params.login || null;
  }

  const { error } = await supabase.from('user_avatars').upsert([payload]);

  return { error, nowIso };
}
