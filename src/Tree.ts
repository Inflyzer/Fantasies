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

function getAllowedNormForPath(floors: string[][], pickedNorm: Set<string>): { allowedNorm: Set<string>; activeFloorIdx: number } | null {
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

  return { allowedNorm, activeFloorIdx };
}

export function isPathPossible(fantasies: Fantasy[], targetPath: string[]): boolean {
  if (targetPath.length === 0) return true;
  const pickedNorm = new Set(targetPath.map(norm));
  if (pickedNorm.size !== targetPath.length) return false;

  return fantasies.some((f) => getAllowedNormForPath(f.steps, pickedNorm) !== null);
}

export function getCardsForPath(fantasies: Fantasy[], targetPath: string[]) {
  const map = new Map<string, { text: string }>();
  const pickedNorm = new Set(targetPath.map(norm));
  if (pickedNorm.size !== targetPath.length) return [];

  for (const f of fantasies) {
    const res = getAllowedNormForPath(f.steps, pickedNorm);
    if (!res || res.activeFloorIdx === -1) continue;

    for (const text of f.steps[res.activeFloorIdx]) {
      const key = norm(text);
      if (key && !pickedNorm.has(key) && !map.has(key)) {
        map.set(key, { text });
      }
    }
  }

  return Array.from(map.values());
}
