import { type CategoryId, type Fantasy, type FantasyFloor } from './Types';

export const FLOOR_SEP = '|||';
export const ANY_PREFIX = 'ANY:::';

export const norm = (str: string) => str.trim().toLowerCase();

export const getComboKey = (path: string[], category?: CategoryId) =>
  path.length === 0
    ? category || 'fantasies'
    : path
        .map((w) => norm(w))
        .sort()
        .join(FLOOR_SEP);

export const isCategoryRootKey = (key: string | null | undefined): boolean =>
  key === 'startups' || key === 'travel' || key === 'stories' || key === 'fantasies';

export const unpackFloors = (steps: unknown): FantasyFloor[] => {
  if (!Array.isArray(steps)) return [];
  return steps
    .map((s) => {
      if (s && typeof s === 'object' && !Array.isArray(s) && Array.isArray((s as any).words)) {
        const obj = s as any;
        return {
          mode: obj.mode === 'any' ? 'any' : 'all',
          words: obj.words.map(String).filter(Boolean),
        } as FantasyFloor;
      }
      if (Array.isArray(s)) {
        return { mode: 'all', words: s.map(String).filter(Boolean) } as FantasyFloor;
      }
      let raw = String(s || '');
      let mode: 'all' | 'any' = 'all';
      if (raw.startsWith(ANY_PREFIX)) {
        mode = 'any';
        raw = raw.slice(ANY_PREFIX.length);
      }
      return {
        mode,
        words: raw.split(FLOOR_SEP).map((w) => w.trim()).filter(Boolean),
      } as FantasyFloor;
    })
    .filter((fl) => fl.words.length > 0);
};

export const packFloors = (floors: FantasyFloor[]): string[] => {
  return floors
    .map((fl) => {
      const joined = fl.words.join(FLOOR_SEP);
      return fl.mode === 'any' ? `${ANY_PREFIX}${joined}` : joined;
    })
    .filter(Boolean);
};

function evaluatePath(
  floors: FantasyFloor[],
  pickedNorm: Set<string>
): { activeFloorIdx: number } | null {
  if (floors.length === 0) return null;

  let activeFloorIdx = -1;
  for (let fIdx = 0; fIdx < floors.length; fIdx++) {
    const fl = floors[fIdx];
    const pickedOnFloor = fl.words.filter((w) => pickedNorm.has(norm(w)));

    if (fl.mode === 'any') {
      if (pickedOnFloor.length > 1) return null;
      if (pickedOnFloor.length === 0) {
        activeFloorIdx = fIdx;
        break;
      }
    } else {
      if (pickedOnFloor.length < fl.words.length) {
        activeFloorIdx = fIdx;
        break;
      }
    }
  }

  const maxIdx = activeFloorIdx === -1 ? floors.length - 1 : activeFloorIdx;
  const allowedNorm = new Set<string>();
  for (let i = 0; i <= maxIdx; i++) {
    for (const w of floors[i].words) {
      allowedNorm.add(norm(w));
    }
  }

  for (const p of pickedNorm) {
    if (!allowedNorm.has(p)) return null;
  }

  return { activeFloorIdx };
}

export function isPathPossible(fantasies: Fantasy[], targetPath: string[]): boolean {
  if (targetPath.length === 0) return true;
  const pickedNorm = new Set(targetPath.map(norm));
  if (pickedNorm.size !== targetPath.length) return false;

  return fantasies.some((f) => evaluatePath(f.steps, pickedNorm) !== null);
}

export function getCardsForPath(fantasies: Fantasy[], targetPath: string[]) {
  const map = new Map<string, { text: string }>();
  const pickedNorm = new Set(targetPath.map(norm));
  if (pickedNorm.size !== targetPath.length) return [];

  for (const f of fantasies) {
    const res = evaluatePath(f.steps, pickedNorm);
    if (!res || res.activeFloorIdx === -1) continue;

    for (const text of f.steps[res.activeFloorIdx].words) {
      const key = norm(text);
      if (key && !pickedNorm.has(key) && !map.has(key)) {
        map.set(key, { text });
      }
    }
  }

  return Array.from(map.values());
}
