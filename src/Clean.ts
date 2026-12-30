import { supabase } from './Client';
import { type CategoryId, type Fantasy } from './Types';
import { getComboKey } from './Tree';

export function collectValidComboKeys(fantasies: Fantasy[], category?: CategoryId): Set<string> {
  const valid = new Set<string>(['__GLOBAL__', 'startups', 'travel', 'stories', 'fantasies']);
  if (category) valid.add(category);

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
          valid.add(getComboKey(nextPath, category));
          backtrack(floorIdx + 1, nextPath);
        }
        return;
      }

      function pickSubsets(start: number, chosen: string[]) {
        if (chosen.length > 0) {
          const nextPath = [...currentPath, ...chosen];
          valid.add(getComboKey(nextPath, category));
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
    const categories: CategoryId[] = ['startups', 'travel', 'stories', 'fantasies'];

    const [
      { data: msgKeysRows },
      { data: subs },
      { data: readyRows },
      { data: likeKeysRows },
      { data: shareKeysRows },
    ] = await Promise.all([
      supabase.from('branch_messages').select('category, combo_key'),
      supabase.from('chat_subs').select('category, combo_key'),
      supabase.from('branch_ready').select('category, combo_key'),
      supabase.from('branch_likes').select('category, combo_key'),
      supabase.from('branch_shares').select('category, combo_key'),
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
      const validKeys = collectValidComboKeys(catFantasies, cat);

      const activeSubKeys = new Set<string>(
        (subs || [])
          .filter((s: any) => (s.category || 'fantasies') === cat)
          .map((s: any) => String(s.combo_key))
      );

      const isAlive = (key: string) => validKeys.has(key) || activeSubKeys.has(key);

      const orphanMsgKeys = new Set<string>();
      const orphanReadyKeys = new Set<string>();
      const orphanLikeKeys = new Set<string>();
      const orphanShareKeys = new Set<string>();

      for (const m of msgKeysRows || []) {
        if ((m.category || 'fantasies') !== cat) continue;
        if (!isAlive(m.combo_key)) {
          orphanMsgKeys.add(m.combo_key);
        }
      }

      for (const r of readyRows || []) {
        if ((r.category || 'fantasies') !== cat) continue;
        if (!validKeys.has(r.combo_key)) {
          orphanReadyKeys.add(r.combo_key);
        }
      }

      for (const l of likeKeysRows || []) {
        if ((l.category || 'fantasies') !== cat) continue;
        if (!isAlive(l.combo_key)) {
          orphanLikeKeys.add(l.combo_key);
        }
      }

      for (const sh of shareKeysRows || []) {
        if ((sh.category || 'fantasies') !== cat) continue;
        if (!isAlive(sh.combo_key)) {
          orphanShareKeys.add(sh.combo_key);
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

      if (orphanReadyKeys.size > 0) {
        const readyArr = Array.from(orphanReadyKeys);
        tasks.push(
          Promise.resolve(
            supabase.from('branch_ready').delete().eq('category', cat).in('combo_key', readyArr)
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

      if (orphanShareKeys.size > 0) {
        const shareArr = Array.from(orphanShareKeys);
        tasks.push(
          Promise.resolve(
            supabase.from('branch_shares').delete().eq('category', cat).in('combo_key', shareArr)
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
