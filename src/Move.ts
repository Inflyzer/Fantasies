export interface BlockItem {
  text: string;
  locked: boolean;
}

export const countWords = (t: string) => (t.trim() ? t.trim().split(/\s+/).length : 0);

export function moveArrayItem<T>(list: T[], fromIdx: number, toIdx: number): T[] {
  if (
    fromIdx < 0 ||
    fromIdx >= list.length ||
    toIdx < 0 ||
    toIdx >= list.length ||
    fromIdx === toIdx
  ) {
    return list;
  }
  const next = [...list];
  const [item] = next.splice(fromIdx, 1);
  next.splice(toIdx, 0, item);
  return next;
}

export function moveBlockInFloors(floors: BlockItem[][], fIdx: number, bIdx: number, dir: -1 | 1) {
  const cur = floors[fIdx];
  const nextB = bIdx + dir;

  if (nextB >= 0 && nextB < cur.length) {
    const nextFloors = floors.map((fl, idx) =>
      idx === fIdx ? moveArrayItem(fl, bIdx, nextB) : [...fl]
    );
    return { nextFloors, nextActiveFloor: fIdx };
  }

  const nextF = fIdx + dir;
  if (nextF < 0 || nextF >= floors.length) {
    return { nextFloors: floors, nextActiveFloor: fIdx };
  }

  const copy = floors.map((fl) => fl.map((b) => ({ ...b })));
  const [item] = copy[fIdx].splice(bIdx, 1);
  if (copy[fIdx].length === 0) copy[fIdx].push({ text: '', locked: false });

  const target = copy[nextF];
  if (target.length === 1 && !target[0].locked && !target[0].text.trim()) {
    copy[nextF] = [item];
  } else if (dir === -1) {
    target.push(item);
  } else {
    target.unshift(item);
  }

  return { nextFloors: copy, nextActiveFloor: nextF };
}
