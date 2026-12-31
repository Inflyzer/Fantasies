import React from 'react';

interface Props {
  basket: string[];
  activeFloorIdx: number;
  onDragStartWord: (word: string) => void;
  onDragEndWord: () => void;
  onPickWord: (word: string) => void;
}

export default function Basket({
  basket,
  activeFloorIdx,
  onDragStartWord,
  onDragEndWord,
  onPickWord,
}: Props) {
  return (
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
                onDragStart={() => onDragStartWord(word)}
                onDragEnd={onDragEndWord}
                onClick={() => onPickWord(word)}
              >
                + {word}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
