import { supabase } from './Client';
import { type ProfileThemeId } from './Types';
import { VALID_PROFILE_THEMES, parseProfileNick, resolveUserNick } from './Nicks';
import { parseThemeId } from './Profiledata';
import { readCache, writeCache } from './Cache';

export interface UserIdentityRecord {
  author: string;
  avatarUrl: string | null;
  nick: string | null;
  ownerTheme: ProfileThemeId;
}

const memoryMap = new Map<string, UserIdentityRecord>();

function cacheKey(author: string): string {
  return `uid_identity_v2::${author.trim().toLowerCase()}`;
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

function extractNickFromRow(row: any): string | null {
  const direct = parseProfileNick(row?.nick);
  if (direct) return direct;
  const nicks = row?.nicks;
  if (nicks && typeof nicks === 'object' && !Array.isArray(nicks)) {
    const theme = parseThemeId(row?.profile_theme) || 'malachite';
    const fromTheme = parseProfileNick(nicks[theme]) || parseProfileNick(nicks.malachite);
    if (fromTheme) return fromTheme;
    for (const key of VALID_PROFILE_THEMES) {
      const candidate = parseProfileNick(nicks[key]);
      if (candidate) return candidate;
    }
  }
  return null;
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
      .select('author, url, nick, nicks, profile_theme')
      .in('author', uniqueMissing);

    for (const row of data || []) {
      if (!row.author) continue;
      const rec: UserIdentityRecord = {
        author: String(row.author),
        avatarUrl: row.url || null,
        nick: extractNickFromRow(row),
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
  identity?: UserIdentityRecord | null
): string {
  if (!author) return '';
  return resolveUserNick(identity?.nick);
}
