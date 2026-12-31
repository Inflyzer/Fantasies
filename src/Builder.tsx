import React, { useState } from 'react';
import { moveBlockInFloors, type FloorDraft } from './Order';
import Basket from './Basket';
import Floorcard from './Floorcard';

interface Props {
  title: string;
  isBranching: boolean;
  basket: string[];
  floors: FloorDraft[];
  saving: boolean;
  submitLabel: string;
  onMoveFromBasket: (word: string, targetFloorIdx: number) => void;
  onReturnToBasket: (floorIdx: number, blockIdx: number, word: string) => void;
  onFloorsChange: React.Dispatch<React.SetStateAction<FloorDraft[]>>;
  onRemoveFloor: (floorIdx: number) => void;
  onSave: () => void;
  onCancel: () => void;
}

export default function FloorBuilder({
  title,
  isBranching,
  basket,
  floors,
  saving,
  submitLabel,
  onMoveFromBasket,
  onReturnToBasket,
  onFloorsChange,
  onRemoveFloor,
  onSave,
  onCancel,
}: Props) {
  const [activeFloorIdx, setActiveFloorIdx] = useState(0);
  const [draggedWord, setDraggedWord] = useState<string | null>(null);

  const handleToggleFloorMode = (floorIdx: number) => {
    onFloorsChange((prev) =>
      prev.map((fl, fIdx) => {
        if (fIdx !== floorIdx || fl.blocks.length <= 1) return fl;
        return { ...fl, mode: fl.mode === 'all' ? 'any' : 'all' };
      })
    );
  };

  const handleBlockChange = (floorIdx: number, blockIdx: number, rawValue: string, limit: number) => {
    const words = rawValue.trim().split(/\s+/).filter(Boolean);
    let nextValue = rawValue;

    if (words.length > limit) {
      nextValue = words.slice(0, limit).join(' ');
    } else if (words.length === limit && /\s$/.test(rawValue)) {
      nextValue = rawValue.trimEnd();
    }

    onFloorsChange((prev) =>
      prev.map((fl, fIdx) =>
        fIdx === floorIdx
          ? {
              ...fl,
              blocks: fl.blocks.map((b, bIdx) => (bIdx === blockIdx ? { ...b, text: nextValue } : b)),
            }
          : fl
      )
    );
  };

  const handleMove = (floorIdx: number, blockIdx: number, dir: -1 | 1) => {
    const { nextFloors, nextActiveFloor } = moveBlockInFloors(floors, floorIdx, blockIdx, dir);
    setActiveFloorIdx(nextActiveFloor);
    onFloorsChange(
      nextFloors.map((fl) => (fl.blocks.length <= 1 ? { ...fl, mode: 'all' } : fl))
    );
  };

  const addBlock = (floorIdx: number) => {
    setActiveFloorIdx(floorIdx);
    onFloorsChange((prev) =>
      prev.map((fl, fIdx) =>
        fIdx === floorIdx ? { ...fl, blocks: [...fl.blocks, { text: '', locked: false }] } : fl
      )
    );
  };

  const removeBlock = (floorIdx: number, blockIdx: number) => {
    onFloorsChange((prev) =>
      prev.map((fl, fIdx) => {
        if (fIdx !== floorIdx) return fl;
        const filtered = fl.blocks.filter((_, bIdx) => bIdx !== blockIdx);
        const nextBlocks = filtered.length > 0 ? filtered : [{ text: '', locked: false }];
        return {
          ...fl,
          mode: nextBlocks.length <= 1 ? 'all' : fl.mode,
          blocks: nextBlocks,
        };
      })
    );
  };

  const addFloor = () => {
    onFloorsChange((prev) => {
      const next: FloorDraft[] = [...prev, { mode: 'all', blocks: [{ text: '', locked: false }] }];
      setActiveFloorIdx(next.length - 1);
      return next;
    });
  };

  return (
    <div className="feed-container feed-full-bleed builder-full-bleed">
      <div className="breadcrumbs">{title}</div>

      <div className="builder-body">
        {isBranching && (
          <Basket
            basket={basket}
            activeFloorIdx={activeFloorIdx}
            onDragStartWord={setDraggedWord}
            onDragEndWord={() => setDraggedWord(null)}
            onPickWord={(word) => onMoveFromBasket(word, activeFloorIdx)}
          />
        )}

        {floors.map((floor, floorIdx) => (
          <Floorcard
            key={floorIdx}
            floor={floor}
            floorIdx={floorIdx}
            totalFloors={floors.length}
            isActive={isBranching && activeFloorIdx === floorIdx}
            draggedWord={draggedWord}
            onSelectFloor={() => setActiveFloorIdx(floorIdx)}
            onToggleMode={() => handleToggleFloorMode(floorIdx)}
            onRemoveFloor={() => {
              onRemoveFloor(floorIdx);
              setActiveFloorIdx((p) => Math.max(0, p - 1));
            }}
            onDropWord={(word) => {
              onMoveFromBasket(word, floorIdx);
              setDraggedWord(null);
            }}
            onBlockChange={(blockIdx, val, limit) => handleBlockChange(floorIdx, blockIdx, val, limit)}
            onMoveBlock={(blockIdx, dir) => handleMove(floorIdx, blockIdx, dir)}
            onRemoveBlock={(blockIdx) => removeBlock(floorIdx, blockIdx)}
            onReturnToBasket={(blockIdx, word) => onReturnToBasket(floorIdx, blockIdx, word)}
            onAddBlock={() => addBlock(floorIdx)}
          />
        ))}

        <button type="button" className="btn-ghost full-btn" onClick={addFloor}>
          + Добавить этаж №{floors.length + 1}
        </button>

        <button type="button" className="btn-pink" onClick={onSave} disabled={saving}>
          {saving ? 'Сохраняем...' : submitLabel}
        </button>

        <button type="button" className="btn-ghost full-btn cancel-btn" onClick={onCancel}>
          Отмена
        </button>
      </div>
    </div>
  );
}
