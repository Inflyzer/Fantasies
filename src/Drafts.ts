export interface DraftRecord {
  text: string;
  updatedAt: string;
}

const PREFIX = 'app_draft_v1::';
export const DRAFT_CHANGED_EVENT = 'app:draft-changed';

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
  try {
    if (!text.trim()) {
      localStorage.removeItem(key);
    } else {
      localStorage.setItem(
        key,
        JSON.stringify({ text, updatedAt: new Date().toISOString() })
      );
    }
    window.dispatchEvent(new CustomEvent(DRAFT_CHANGED_EVENT, { detail: { scope, targetKey } }));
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
