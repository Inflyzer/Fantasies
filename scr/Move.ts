export interface BlockItem { text: string; locked: boolean; }

export const countWords = (t: string) => (t.trim() ? t.trim().split(/\s+/).length : 0);

export function moveBlockInFloors(floors: BlockItem[][], fIdx: number, bIdx: number, dir: -1 | 1) {
  const copy = floors.map((fl) => fl.map((b) => ({ ...b })));
    const cur = copy[fIdx];
      const nextB = bIdx + dir;
        if (nextB >= 0 && nextB < cur.length) {
            [cur[bIdx], cur[nextB]] = [cur[nextB], cur[bIdx]];
                return { nextFloors: copy, nextActiveFloor: fIdx };
                  }
                    const nextF = fIdx + dir;
                      if (nextF < 0 || nextF >= copy.length) return { nextFloors: floors, nextActiveFloor: fIdx };
                        const [item] = cur.splice(bIdx, 1);
                          if (cur.length === 0) cur.push({ text: '', locked: false });
                            const target = copy[nextF];
                              if (target.length === 1 && !target[0].locked && !target[0].text.trim()) copy[nextF] = [item];
                                else if (dir === -1) target.push(item);
                                  else target.unshift(item);
                                    return { nextFloors: copy, nextActiveFloor: nextF };
                                    }
                                    