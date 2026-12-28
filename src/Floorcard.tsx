import React from 'react';
import { countWords, type FloorDraft } from './Order';

interface Props {
  floor: FloorDraft;
  floorIdx: number;
  totalFloors: number;
  isActive: boolean;
  draggedWord: string | null;
  onSelectFloor: () => void;
  onToggleMode: () => void;
  onRemoveFloor: () => void;
  onDropWord: (word: string) => void;
  onBlockChange: (blockIdx: number, rawValue: string, limit: number) => void;
  onMoveBlock: (blockIdx: number, dir: -1 | 1) => void;
  onRemoveBlock: (blockIdx: number) => void;
  onReturnToBasket: (blockIdx: number, word: string) => void;
  onAddBlock: () => void;
}

export default function Floorcard({
  floor,
  floorIdx,
  totalFloors,
  isActive,
  draggedWord,
  onSelectFloor,
  onToggleMode,
  onRemoveFloor,
  onDropWord,
  onBlockChange,
  onMoveBlock,
  onRemoveBlock,
  onReturnToBasket,
  onAddBlock,
}: Props) {
  const num = floorIdx + 1;
  const limit = num * 5;

  const renderArrows = (blockIdx: number) => {
    const up = floorIdx > 0 || blockIdx > 0;
    const down = floorIdx < totalFloors - 1 || blockIdx < floor.blocks.length - 1;
    if (!up && !down) return null;

    return (
      <div className="move-arrows">
        {up && (
          <button
            type="button"
            className="move-arrow-btn"
            onClick={(e) => {
              e.stopPropagation();
              onMoveBlock(blockIdx, -1);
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
              onMoveBlock(blockIdx, 1);
            }}
          >
            ↓
          </button>
        )}
      </div>
    );
  };

  return (
    <div
      className={`floor-card ${isActive ? 'floor-active' : ''}`}
      onClick={onSelectFloor}
      onDragOver={(e) => e.preventDefault()}
      onDrop={() => {
        if (draggedWord) onDropWord(draggedWord);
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
              onToggleMode();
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
        {totalFloors > 1 && (
          <button
            type="button"
            className="remove-block-btn"
            onClick={(e) => {
              e.stopPropagation();
              onRemoveFloor();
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
              {renderArrows(blockIdx)}
              <button
                type="button"
                className="return-basket-btn"
                onClick={(e) => {
                  e.stopPropagation();
                  onReturnToBasket(blockIdx, block.text);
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
              name={`no_autofill_block_${floorIdx}_${blockIdx}`}
              autoComplete="one-time-code"
              autoCorrect="off"
              spellCheck={false}
              data-form-type="other"
              data-lpignore="true"
              data-1p-ignore="true"
              data-bwignore="true"
              rows={Math.max(1, block.text.split(String.fromCharCode(10)).length, Math.ceil(block.text.length / 26))}
              placeholder={`Новый блок (до ${limit} слов)`}
              value={block.text}
              onFocus={onSelectFloor}
              onChange={(e) => onBlockChange(blockIdx, e.target.value, limit)}
            />
            <div className="block-meta">
              <div className="block-left-actions">
                {renderArrows(blockIdx)}
                {floor.blocks.length > 1 && (
                  <button
                    type="button"
                    className="remove-block-btn"
                    onClick={() => onRemoveBlock(blockIdx)}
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
          onAddBlock();
        }}
      >
        + Блок на этаж №{num}
      </button>
    </div>
  );
}
