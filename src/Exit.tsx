import React from 'react';

interface Props {
  open: boolean;
  onStay: () => void;
}

export default function Exit({ open, onStay }: Props) {
  if (!open) return null;

  return (
    <div className="exit-modal-backdrop" onClick={onStay}>
      <div className="glass-box exit-modal-box" onClick={(e) => e.stopPropagation()}>
        <h3 className="box-title" style={{ marginBottom: 16, fontSize: 17 }}>
          Ты покинешь приложение
        </h3>
        <div className="exit-modal-actions">
          <button type="button" className="btn-pink" onClick={onStay}>
            Остаться
          </button>
        </div>
      </div>
    </div>
  );
}
