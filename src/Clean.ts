import { supabase } from './Client';
import { type Fantasy } from './Types';
import { getComboKey } from './Tree';

export function collectValidComboKeys(fantasies: Fantasy[]): Set<string> {
  const valid = new Set<string>(['__GLOBAL__']);

  for (const f of fantasies) {
    const floors = f.steps || [];
    const n = floors.length;
    if (n === 0) continue;

    function backtrack(floorIdx: number, currentPath: string[]) {
      if (floorIdx >= n) return;
      const floor = floors[floorIdx];
      const floorWords = floor.words;
      const m = floorWords.length;

      if (floor.mode === 'any') {
        for (let i = 0; i < m; i++) {
          const nextPath = [...currentPath, floorWords[i]];
          valid.add(getComboKey(nextPath));
          backtrack(floorIdx + 1, nextPath);
        }
        return;
      }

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

export async function cleanupOrphanChats(fantasies: Fantasy[]) {
  try {
    const categories = ['startups', 'travel', 'stories', 'fantasies'];

    const [{ data: msgKeysRows }, { data: subs }, { data: likes }, { data: views }] = await Promise.all([
      supabase.from('branch_messages').select('category, combo_key').neq('combo_key', '__GLOBAL__'),
      supabase.from('chat_subs').select('category, combo_key').neq('combo_key', '__GLOBAL__'),
      supabase.from('branch_likes').select('category, combo_key').neq('combo_key', '__GLOBAL__'),
      supabase.from('branch_views').select('category, combo_key').neq('combo_key', '__GLOBAL__'),
    ]);

    const extractPath = (url?: string | null, bucket?: Set<string>) => {
      if (!url || !bucket) return;
      const marker = '/chat-files/';
      const idx = url.indexOf(marker);
      if (idx !== -1) {
        const p = decodeURIComponent(url.slice(idx + marker.length).split('?')[0]);
        if (p) bucket.add(p);
      }
    };

    const filesToDelete = new Set<string>();

    for (const cat of categories) {
      const catFantasies = fantasies.filter((f) => (f.category || 'fantasies') === cat);
      const validKeys = collectValidComboKeys(catFantasies);

      const activeSubKeys = new Set<string>(
        (subs || [])
          .filter((s: any) => (s.category || 'fantasies') === cat)
          .map((s: any) => String(s.combo_key))
      );

      const orphanMsgKeys = new Set<string>();
      const orphanLikeKeys = new Set<string>();
      const orphanViewKeys = new Set<string>();

      for (const m of msgKeysRows || []) {
        if ((m.category || 'fantasies') !== cat) continue;
        if (!validKeys.has(m.combo_key) && !activeSubKeys.has(m.combo_key)) {
          orphanMsgKeys.add(m.combo_key);
        }
      }

      for (const l of likes || []) {
        if ((l.category || 'fantasies') !== cat) continue;
        if (!validKeys.has(l.combo_key) && !activeSubKeys.has(l.combo_key)) {
          orphanLikeKeys.add(l.combo_key);
        }
      }

      for (const v of views || []) {
        if ((v.category || 'fantasies') !== cat) continue;
        if (!validKeys.has(v.combo_key) && !activeSubKeys.has(v.combo_key)) {
          orphanViewKeys.add(v.combo_key);
        }
      }

      const tasks: Promise<any>[] = [];

      if (orphanMsgKeys.size > 0) {
        const msgArr = Array.from(orphanMsgKeys);
        const { data: orphanMsgs } = await supabase
          .from('branch_messages')
          .select('file_url, attachments')
          .eq('category', cat)
          .in('combo_key', msgArr);

        for (const m of orphanMsgs || []) {
          extractPath(m.file_url, filesToDelete);
          if (Array.isArray(m.attachments)) {
            for (const a of m.attachments) extractPath(a?.url, filesToDelete);
          }
        }

        tasks.push(
          Promise.resolve(
            supabase.from('branch_messages').delete().eq('category', cat).in('combo_key', msgArr)
          )
        );
      }

      if (orphanLikeKeys.size > 0) {
        const likeArr = Array.from(orphanLikeKeys);
        tasks.push(
          Promise.resolve(
            supabase.from('branch_likes').delete().eq('category', cat).in('combo_key', likeArr)
          )
        );
      }

      if (orphanViewKeys.size > 0) {
        const viewArr = Array.from(orphanViewKeys);
        tasks.push(
          Promise.resolve(
            supabase.from('branch_views').delete().eq('category', cat).in('combo_key', viewArr)
          )
        );
      }

      if (tasks.length > 0) await Promise.all(tasks);
    }

    const filesArr = Array.from(filesToDelete);
    if (filesArr.length > 0) {
      await supabase.storage.from('chat-files').remove(filesArr);
    }
  } catch (e) {
    console.warn('cleanupOrphanChats error:', e);
  }
}
