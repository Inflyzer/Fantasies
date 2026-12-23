import { supabase } from './Db';
import { ChainRecord, unpackFloors, getComboKey } from './Tree';

export function collectValidComboKeys(chains: ChainRecord[]): Set<string> {
  const valid = new Set<string>();
  valid.add('__GLOBAL__');

  for (const chain of chains) {
    const floors = unpackFloors(chain.floors || []);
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

  return valid;
}

export async function cleanupOrphanChats(chains: ChainRecord[]) {
  try {
    const validKeys = collectValidComboKeys(chains);

    const [{ data: msgs }, { data: subs }, { data: likes }] = await Promise.all([
      supabase.from('branch_messages').select('combo_key, file_url'),
      supabase.from('chat_subs').select('combo_key'),
      supabase.from('branch_likes').select('combo_key')
    ]);

    const activeSubKeys = new Set<string>();
    (subs || []).forEach((s: any) => activeSubKeys.add(s.combo_key));

    const orphanKeys = new Set<string>();
    const filesToDelete: string[] = [];

    (msgs || []).forEach((m: any) => {
      if (!validKeys.has(m.combo_key) && !activeSubKeys.has(m.combo_key)) {
        orphanKeys.add(m.combo_key);
        if (m.file_url) {
          const marker = '/chat-files/';
          const idx = m.file_url.indexOf(marker);
          if (idx !== -1) {
            const path = decodeURIComponent(m.file_url.slice(idx + marker.length).split('?')[0]);
            if (path) filesToDelete.push(path);
          }
        }
      }
    });

    (likes || []).forEach((l: any) => {
      if (!validKeys.has(l.combo_key) && !activeSubKeys.has(l.combo_key)) {
        orphanKeys.add(l.combo_key);
      }
    });

    if (orphanKeys.size === 0) return;

    const keysArr = Array.from(orphanKeys);

    if (filesToDelete.length > 0) {
      await supabase.storage.from('chat-files').remove(filesToDelete);
    }

    await Promise.all([
      supabase.from('branch_messages').delete().in('combo_key', keysArr),
      supabase.from('branch_likes').delete().in('combo_key', keysArr)
    ]);
  } catch (e) {
    console.warn('cleanupOrphanChats error:', e);
  }
}
