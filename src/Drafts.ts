import { supabase } from './Client';

export interface DraftRecord {
  text: string;
  updatedAt: string;
}

const PREFIX = 'app_draft_v1::';

function storageKey(author: string, scope: string, targetKey: string): string {
  return `${PREFIX}${author.trim().toLowerCase()}::${scope}::${targetKey}`;
}

export function getLocalDraft(author: string, scope: string, targetKey: string): DraftRecord | null {
  if (!author || !targetKey) return null;
  try {
    const raw = localStorage.getItem(storageKey(author, scope, targetKey));
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed.text === 'string' && parsed.text.trim()) {
      return {
        text: parsed.text,
        updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : new Date().toISOString(),
      };
    }
  } catch {}
  return null;
}

export function setLocalDraft(author: string, scope: string, targetKey: string, text: string): void {
  if (!author || !targetKey) return;
  const key = storageKey(author, scope, targetKey);
  if (!text.trim()) {
    try {
      localStorage.removeItem(key);
    } catch {}
    return;
  }
  try {
    localStorage.setItem(
      key,
      JSON.stringify({ text, updatedAt: new Date().toISOString() })
    );
  } catch {}
}

export function getAllLocalDrafts(author: string, scope: string): Map<string, DraftRecord> {
  const map = new Map<string, DraftRecord>();
  if (!author) return map;
  const head = `${PREFIX}${author.trim().toLowerCase()}::${scope}::`;
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (!k || !k.startsWith(head)) continue;
      const targetKey = k.slice(head.length);
      const raw = localStorage.getItem(k);
      if (!raw) continue;
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed.text === 'string' && parsed.text.trim()) {
        map.set(targetKey, {
          text: parsed.text,
          updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : '',
        });
      }
    }
  } catch {}
  return map;
}

export async function fetchCloudDraft(
  author: string,
  scope: string,
  targetKey: string
): Promise<DraftRecord | null> {
  if (!author || !targetKey) return null;
  const { data, error } = await supabase
    .from('chat_drafts')
    .select('text, updated_at')
    .eq('author', author)
    .eq('scope', scope)
    .eq('target_key', targetKey)
    .maybeSingle();

  if (error || !data || !data.text || !String(data.text).trim()) return null;
  return {
    text: String(data.text),
    updatedAt: String(data.updated_at || ''),
  };
}

export async function fetchAllCloudDrafts(
  author: string,
  scope: string
): Promise<Map<string, DraftRecord>> {
  const map = new Map<string, DraftRecord>();
  if (!author) return map;
  const { data, error } = await supabase
    .from('chat_drafts')
    .select('target_key, text, updated_at')
    .eq('author', author)
    .eq('scope', scope);

  if (error || !data) return map;
  for (const row of data as any[]) {
    if (row.target_key && row.text && String(row.text).trim()) {
      map.set(String(row.target_key), {
        text: String(row.text),
        updatedAt: String(row.updated_at || ''),
      });
    }
  }
  return map;
}

export async function syncCloudDraftOnExit(
  author: string,
  scope: string,
  targetKey: string,
  text: string
): Promise<void> {
  if (!author || !targetKey) return;
  const clean = text.trim();
  if (!clean) {
    await deleteCloudDraft(author, scope, targetKey);
    return;
  }
  await supabase.from('chat_drafts').upsert([
    {
      author,
      scope,
      target_key: targetKey,
      text,
      updated_at: new Date().toISOString(),
    },
  ]);
}

export async function deleteCloudDraft(
  author: string,
  scope: string,
  targetKey: string
): Promise<void> {
  if (!author || !targetKey) return;
  await supabase
    .from('chat_drafts')
    .delete()
    .eq('author', author)
    .eq('scope', scope)
    .eq('target_key', targetKey);
}
