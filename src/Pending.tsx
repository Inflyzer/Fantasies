import React, { useState } from 'react';
import { type PendingFileItem } from './Types';
import AudioPlayer from './Audio';

interface Props {
  items: PendingFileItem[];
  onRemove: (id: string) => void;
}

export default function PendingGallery({ items, onRemove }: Props) {
  const [inspectItem, setInspectItem] = useState<PendingFileItem | null>(null);

  if (items.length === 0) return null;

  return (
    <>
      <div className="pending-gallery">
        {items.map((item) => {
          const isImg = item.type.startsWith('image/');
          const isVid = item.type.startsWith('video/');
          const isAud = item.type.startsWith('audio/');
          return (
            <div key={item.id} className="pending-thumb" onClick={() => setInspectItem(item)}>
              {isImg ? (
                <img src={item.previewUrl} alt={item.name} />
              ) : isVid ? (
                <video src={item.previewUrl} muted playsInline />
              ) : (
                <div className="pending-doc">
                  <span>{isAud ? '🎤' : '📄'}</span>
                  <small>{isAud ? 'Аудио' : item.name}</small>
                </div>
              )}

              {isVid && <span className="pending-vid-badge">▶</span>}

              {item.uploading && (
                <div className="pending-overlay">
                  <span>{item.progress}%</span>
                  <div className="pending-bar">
                    <div className="pending-bar-fill" style={{ width: `${item.progress}%` }} />
                  </div>
                </div>
              )}

              <button
                type="button"
                className="pending-remove-btn"
                onClick={(e) => {
                  e.stopPropagation();
                  onRemove(item.id);
                }}
                title="Удалить файл"
              >
                ✕
              </button>
            </div>
          );
        })}
      </div>

      {inspectItem && (
        <div className="img-lightbox" onClick={() => setInspectItem(null)}>
          {inspectItem.type.startsWith('video/') ? (
            <video
              src={inspectItem.previewUrl}
              controls
              autoPlay
              playsInline
              onClick={(e) => e.stopPropagation()}
              style={{ maxWidth: '100%', maxHeight: '100%', borderRadius: 12 }}
            />
          ) : inspectItem.type.startsWith('image/') ? (
            <img src={inspectItem.previewUrl} alt={inspectItem.name} />
          ) : inspectItem.type.startsWith('audio/') ? (
            <div className="glass-box" onClick={(e) => e.stopPropagation()}>
              <AudioPlayer src={inspectItem.previewUrl} />
            </div>
          ) : (
            <div className="glass-box" style={{ textAlign: 'center' }}>
              {inspectItem.name}
            </div>
          )}
        </div>
      )}
    </>
  );
}
