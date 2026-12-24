import { supabase } from './Db';
import { type Fantasy } from './Edit';
import { CATEGORY_LIST, isValidCategory, type CategoryId } from './Link';
import { getComboKey } from './Tree';

export function collectValidComboKeysByCategory(fantasies: Fantasy[]): Map<CategoryId, Set<string>> {
  const byCat = new Map<CategoryId, Set<string>>();
  for (const catId of CATEGORY_LIST) {
    byCat.set(catId, new Set<string>(['__GLOBAL__']));
  }

  for (const f of fantasies) {
    const valid = byCat.get(f.category);
    if (!valid) continue;

    const floors = f.steps || [];
    const n = floors.length;
    if (n === 0) continue;

    function backtrack(floorIdx: number, currentPath: string[]) {
      if (floorIdx >= n) return;
      const floorWords = floors[floorIdx];
      const m = floorWords.length;

      function pickSubsets(start: number, chosen: string[]) {
        if (chosen.length > 0) {
          const nextPath = [...currentPath, ...chosen];
          valid.add(getComboKey(nextPath));
          if (chosen.length === m) {
            backtrack(floorIdx + 1, nextPath);
          }
        }
        for (let i = start; i < m; i++) {
          pickSubsets(i + 1, [...chosen, floorWords[i]]);
        }
      }

      pickSubsets(0, []);
    }

    backtrack(0, []);
  }

  return byCat;
}

export async function cleanupOrphanChats(fantasies: Fantasy[]) {
  try {
    const validByCat = collectValidComboKeysByCategory(fantasies);

    const [{ data: msgs }, { data: subs }, { data: likes }] = await Promise.all([
      supabase.from('branch_messages').select('category, combo_key, file_url, attachments'),
      supabase.from('chat_subs').select('category, combo_key'),
      supabase.from('branch_likes').select('category, combo_key'),
    ]);

    const activeSubUids = new Set<string>(
      (subs || []).map((s: any) => {
        const c: CategoryId = isValidCategory(s.category) ? s.category : 'fantasies';
        return `${c}::${s.combo_key}`;
      })
    );

    const orphans: { category: CategoryId; combo_key: string }[] = [];
    const seenOrphanUids = new Set<string>();
    const filesToDelete = new Set<string>();

    const addOrphan = (cat: CategoryId, comboKey: string) => {
      const uid = `${cat}::${comboKey}`;
      if (!seenOrphanUids.has(uid)) {
        seenOrphanUids.add(uid);
        orphans.push({ category: cat, combo_key: comboKey });
      }
    };

    const extractPath = (url?: string | null) => {
      if (!url) return;
      const marker = '/chat-files/';
      const idx = url.indexOf(marker);
      if (idx !== -1) {
        const p = decodeURIComponent(url.slice(idx + marker.length).split('?')[0]);
        if (p) filesToDelete.add(p);
      }
    };

    for (const m of msgs || []) {
      const cat: CategoryId = isValidCategory(m.category) ? m.category : 'fantasies';
      const validKeys = validByCat.get(cat) || new Set(['__GLOBAL__']);
      const uid = `${cat}::${m.combo_key}`;

      if (!validKeys.has(m.combo_key) && !activeSubUids.has(uid)) {
        addOrphan(cat, m.combo_key);
        extractPath(m.file_url);
        if (Array.isArray(m.attachments)) {
          for (const a of m.attachments) extractPath(a?.url);
        }
      }
    }

    for (const l of likes || []) {
      const cat: CategoryId = isValidCategory(l.category) ? l.category : 'fantasies';
      const validKeys = validByCat.get(cat) || new Set(['__GLOBAL__']);
      const uid = `${cat}::${l.combo_key}`;

      if (!validKeys.has(l.combo_key) && !activeSubUids.has(uid)) {
        addOrphan(cat, l.combo_key);
      }
    }

    if (orphans.length === 0) return;

    const filesArr = Array.from(filesToDelete);
    if (filesArr.length > 0) {
      await supabase.storage.from('chat-files').remove(filesArr);
    }

    await Promise.all(
      orphans.flatMap((o) => [
        supabase.from('branch_messages').delete().eq('category', o.category).eq('combo_key', o.combo_key),
        supabase.from('branch_likes').delete().eq('category', o.category).eq('combo_key', o.combo_key),
      ])
    );
  } catch (e) {
    console.warn('cleanupOrphanChats error:', e);
  }
}
