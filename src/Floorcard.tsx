import React from 'react';
import { type FloorDraft } from './Order';
import { IconTrash } from './Acticons';
import Blockcard from './Blockcard';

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
  const canDeleteBlock = floor.blocks.length > 1;
  const isLockedSingle = floor.blocks.length <= 1;
  const isAny = !isLockedSingle && floor.mode === 'any';
  const isFloorSealed = totalFloors <= 1;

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
            role="switch"
            aria-checked={isAny}
            disabled={isLockedSingle}
            className={`floor-mode-window ${isAny ? 'is-any' : ''} ${
              isLockedSingle ? 'is-single-sealed' : ''
            }`}
            onClick={(e) => {
              e.stopPropagation();
              if (!isLockedSingle) onToggleMode();
            }}
            title={
              isLockedSingle
                ? 'Добавь второй блок на этаж, чтобы выбрать режим'
                : isAny
                ? 'Выбор любого одного блока закрывает весь этаж'
                : 'Нужно пройти все блоки этажа'
            }
          >
            <span className="floor-mode-shuttle" aria-hidden="true">
              <span className="floor-mode-side">Все</span>
              <span className="floor-mode-knob" />
              <span className="floor-mode-side">Один из</span>
            </span>
          </button>
        </div>

        <button
          type="button"
          disabled={isFloorSealed}
          className={`floor-del-circle ${isFloorSealed ? 'is-sealed' : ''}`}
          onClick={(e) => {
            e.stopPropagation();
            if (!isFloorSealed) onRemoveFloor();
          }}
          aria-label="Удалить этаж"
          title={isFloorSealed ? 'Нельзя удалить единственный этаж' : 'Удалить этаж'}
        >
          <span className="floor-del-icon" aria-hidden="true">
            <IconTrash />
          </span>
        </button>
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
            <Blockcard
              text={block.text}
              floorIdx={floorIdx}
              blockIdx={blockIdx}
              limit={limit}
              canDelete={canDeleteBlock}
              onSelectFloor={onSelectFloor}
              onChange={(val) => onBlockChange(blockIdx, val, limit)}
              onDelete={() => onRemoveBlock(blockIdx)}
            />

            {renderArrows(blockIdx) && (
              <div className="block-arrows-below">
                {renderArrows(blockIdx)}
              </div>
            )}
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
