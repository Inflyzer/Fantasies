import { FLOOR_SEP, type Fantasy } from './Edit';

export const norm = (str: string) => str.trim().toLowerCase();

export const getComboKey = (path: string[]) =>
  path.length === 0
    ? '__GLOBAL__'
    : path
        .map((w) => norm(w))
        .sort()
        .join('|||');

export const unpackFloors = (steps: unknown): string[][] => {
  if (!Array.isArray(steps)) return [];
  return steps.map((s) =>
    Array.isArray(s) ? s.map(String) : String(s).split(FLOOR_SEP).filter(Boolean)
  );
};

function matchFloorsState(floors: string[][], pickedNorm: Set<string>) {
  if (floors.length === 0) return null;

  let activeFloorIdx = -1;
  for (let fIdx = 0; fIdx < floors.length; fIdx++) {
    const isFloorCleared = floors[fIdx].every((w) => pickedNorm.has(norm(w)));
    if (!isFloorCleared) {
      activeFloorIdx = fIdx;
      break;
    }
  }

  const maxIdx = activeFloorIdx === -1 ? floors.length - 1 : activeFloorIdx;
  const allowedNorm = new Set<string>();
  for (let i = 0; i <= maxIdx; i++) {
    for (const w of floors[i]) {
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

  return fantasies.some((f) => matchFloorsState(f.steps, pickedNorm) !== null);
}

export function getCardsForPath(fantasies: Fantasy[], targetPath: string[]) {
  const map = new Map<string, { text: string; hasNext: boolean }>();
  const pickedNorm = new Set(targetPath.map(norm));

  if (pickedNorm.size !== targetPath.length) return [];

  for (const f of fantasies) {
    const match = matchFloorsState(f.steps, pickedNorm);
    if (!match || match.activeFloorIdx === -1) continue;

    const floors = f.steps;
    const remaining = floors[match.activeFloorIdx].filter((w) => !pickedNorm.has(norm(w)));
    const totalBlocksInChain = floors.reduce((sum, fl) => sum + fl.length, 0);
    const hasNext = pickedNorm.size + 1 < totalBlocksInChain;

    for (const text of remaining) {
      const key = norm(text);
      if (!key) continue;
      const existing = map.get(key);
      if (!existing) {
        map.set(key, { text, hasNext });
      } else if (hasNext) {
        existing.hasNext = true;
      }
    }
  }

  return Array.from(map.values());
}
