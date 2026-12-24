import React, { useState } from 'react';
import { countWords, moveBlockInFloors, type BlockItem, type FloorDraft } from './Move';

export type { BlockItem, FloorDraft };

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
      prev.map((fl, fIdx) =>
        fIdx === floorIdx ? { ...fl, mode: fl.mode === 'all' ? 'any' : 'all' } : fl
      )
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
    onFloorsChange(nextFloors);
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
        const next = fl.blocks.filter((_, bIdx) => bIdx !== blockIdx);
        return { ...fl, blocks: next.length > 0 ? next : [{ text: '', locked: false }] };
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

  const renderArrows = (floorIdx: number, blockIdx: number) => {
    const up = floorIdx > 0 || blockIdx > 0;
    const down = floorIdx < floors.length - 1 || blockIdx < floors[floorIdx].blocks.length - 1;
    if (!up && !down) return null;

    return (
      <div className="move-arrows">
        {up && (
          <button
            type="button"
            className="move-arrow-btn"
            onClick={(e) => {
              e.stopPropagation();
              handleMove(floorIdx, blockIdx, -1);
            }}
          >
            ↑
          </button>
        )}
        {down && (
          <button
            type="button"
            className="move-arrow-btn"
            onClick={(e) => {
              e.stopPropagation();
              handleMove(floorIdx, blockIdx, 1);
            }}
          >
            ↓
          </button>
        )}
      </div>
    );
  };

  return (
    <div className="glass-box">
      <h3 className="box-title">{title}</h3>

      {isBranching && (
        <div className="basket-box">
          <div className="basket-header">Корзина пройденных блоков ({basket.length})</div>
          {basket.length === 0 ? (
            <div className="basket-empty">Все блоки расставлены по этажам ✓</div>
          ) : (
            <>
              <div className="basket-hint">
                Нажми или перетащи блок на <b>Этаж №{activeFloorIdx + 1}</b>:
              </div>
              <div className="basket-chips">
                {basket.map((word, idx) => (
                  <button
                    key={`${word}-${idx}`}
                    type="button"
                    draggable
                    className="basket-chip"
                    onDragStart={() => setDraggedWord(word)}
                    onDragEnd={() => setDraggedWord(null)}
                    onClick={() => onMoveFromBasket(word, activeFloorIdx)}
                  >
                    + {word}
                  </button>
                ))}
              </div>
            </>
          )}
        </div>
      )}

      {floors.map((floor, floorIdx) => {
        const num = floorIdx + 1;
        const limit = num * 5;
        const isActive = isBranching && activeFloorIdx === floorIdx;

        return (
          <div
            key={floorIdx}
            className={`floor-card ${isActive ? 'floor-active' : ''}`}
            onClick={() => setActiveFloorIdx(floorIdx)}
            onDragOver={(e) => e.preventDefault()}
            onDrop={() => {
              if (draggedWord) {
                onMoveFromBasket(draggedWord, floorIdx);
                setDraggedWord(null);
              }
            }}
          >
            <div className="floor-header">
              <div className="floor-title-group">
                <span className="floor-badge">
                  Этаж №{num} {isActive ? '•' : ''}
                </span>
                <button
                  type="button"
                  className={`floor-mode-toggle ${floor.mode === 'any' ? 'is-any' : ''}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    handleToggleFloorMode(floorIdx);
                  }}
                  title={
                    floor.mode === 'any'
                      ? 'Выбор любого одного блока закрывает весь этаж'
                      : 'Нужно пройти все блоки этажа'
                  }
                >
                  {floor.mode === 'any' ? 'Один из' : 'Все'}
                </button>
              </div>
              {floors.length > 1 && (
                <button
                  type="button"
                  className="remove-block-btn"
                  onClick={(e) => {
                    e.stopPropagation();
                    onRemoveFloor(floorIdx);
                    setActiveFloorIdx((p) => Math.max(0, p - 1));
                  }}
                >
                  Удалить этаж
                </button>
              )}
            </div>

            {floor.blocks.map((block, blockIdx) =>
              block.locked ? (
                <div key={blockIdx} className="locked-block-pill">
                  <span>{block.text}</span>
                  <div className="pill-controls">
                    {renderArrows(floorIdx, blockIdx)}
                    <button
                      type="button"
                      className="return-basket-btn"
                      onClick={(e) => {
                        e.stopPropagation();
                        onReturnToBasket(floorIdx, blockIdx, block.text);
                      }}
                    >
                      ×
                    </button>
                  </div>
                </div>
              ) : (
                <div key={blockIdx} className="block-field">
                  <textarea
                    className="input block-textarea"
                    rows={Math.max(1, block.text.split('\n').length, Math.ceil(block.text.length / 26))}
                    placeholder={`Новый блок (до ${limit} слов)`}
                    value={block.text}
                    onFocus={() => setActiveFloorIdx(floorIdx)}
                    onChange={(e) => handleBlockChange(floorIdx, blockIdx, e.target.value, limit)}
                  />
                  <div className="block-meta">
                    <div className="block-left-actions">
                      {renderArrows(floorIdx, blockIdx)}
                      {floor.blocks.length > 1 && (
                        <button
                          type="button"
                          className="remove-block-btn"
                          onClick={() => removeBlock(floorIdx, blockIdx)}
                        >
                          Удалить блок
                        </button>
                      )}
                    </div>
                    <span>
                      {countWords(block.text)} / {limit} слов
                    </span>
                  </div>
                </div>
              )
            )}

            <button
              type="button"
              className="btn-ghost add-block-btn"
              onClick={(e) => {
                e.stopPropagation();
                addBlock(floorIdx);
              }}
            >
              + Блок на этаж №{num}
            </button>
          </div>
        );
      })}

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
  );
}
