import { supabase } from './Client';
import { type CategoryId, type NickDisplayMode, type ProfileNicks, type ProfileThemeId } from './Types';
import { parseNickDisplayMode, parseProfileNicks, resolvePublicNick } from './Nicks';
import { parseThemeId } from './Profiledata';
import { readCache, writeCache } from './Cache';

export interface UserIdentityRecord {
  author: string;
  avatarUrl: string | null;
  nicks: ProfileNicks;
  nickMode: NickDisplayMode;
  ownerTheme: ProfileThemeId;
}

const memoryMap = new Map<string, UserIdentityRecord>();

function cacheKey(author: string): string {
  return `uid_identity::${author.trim().toLowerCase()}`;
}

export function getCachedIdentity(author: string): UserIdentityRecord | null {
  const norm = author.trim().toLowerCase();
  if (!norm) return null;
  const inMem = memoryMap.get(norm);
  if (inMem) return inMem;
  const inStore = readCache<UserIdentityRecord>(cacheKey(norm));
  if (inStore) {
    memoryMap.set(norm, inStore);
    return inStore;
  }
  return null;
}

export function putCachedIdentity(rec: UserIdentityRecord): void {
  const norm = rec.author.trim().toLowerCase();
  if (!norm) return;
  memoryMap.set(norm, rec);
  writeCache(cacheKey(norm), rec);
}

export async function fetchUserIdentities(authors: string[]): Promise<Map<string, UserIdentityRecord>> {
  const result = new Map<string, UserIdentityRecord>();
  const missing: string[] = [];

  for (const raw of authors) {
    const clean = raw.trim();
    if (!clean) continue;
    const norm = clean.toLowerCase();
    const cached = getCachedIdentity(norm);
    if (cached) {
      result.set(norm, cached);
    } else {
      missing.push(clean);
    }
  }

  const uniqueMissing = Array.from(new Set(missing));
  if (uniqueMissing.length > 0) {
    const { data } = await supabase
      .from('user_avatars')
      .select('author, url, nicks, nick_mode, profile_theme')
      .in('author', uniqueMissing);

    for (const row of data || []) {
      if (!row.author) continue;
      const rec: UserIdentityRecord = {
        author: String(row.author),
        avatarUrl: row.url || null,
        nicks: parseProfileNicks(row.nicks),
        nickMode: parseNickDisplayMode(row.nick_mode),
        ownerTheme: parseThemeId(row.profile_theme) || 'malachite',
      };
      putCachedIdentity(rec);
      result.set(rec.author.trim().toLowerCase(), rec);
    }
  }

  return result;
}

export function formatAuthorNick(
  author: string,
  identity: UserIdentityRecord | undefined | null,
  scope: 'profile' | 'direct' | 'category',
  category?: CategoryId
): string {
  if (!author) return '';
  if (!identity) {
    return resolvePublicNick({ scope, category });
  }
  return resolvePublicNick({
    nicks: identity.nicks,
    nickMode: identity.nickMode,
    ownerTheme: identity.ownerTheme,
    scope,
    category,
  });
}
