import React, { useState } from 'react';
import { type PendingFileItem } from './Types';
import AudioPlayer from './Audio';

interface Props {
  items: PendingFileItem[];
  onRemove: (id: string) => void;
}

const RING_R = 16;
const RING_C = 2 * Math.PI * RING_R;

export default function PendingGallery({ items, onRemove }: Props) {
  const [inspectItem, setInspectItem] = useState<PendingFileItem | null>(null);

  if (items.length === 0) return null;

  const audioItems = items.filter((item) => item.type.startsWith('audio/'));
  const mediaItems = items.filter((item) => !item.type.startsWith('audio/'));

  return (
    <>
      {mediaItems.length > 0 && (
        <div className="pending-gallery">
          {mediaItems.map((item) => {
            const isImg = item.type.startsWith('image/');
            const isVid = item.type.startsWith('video/');
            const pct = Math.max(0, Math.min(100, item.progress));
            const dashOffset = RING_C * (1 - pct / 100);

            return (
              <div key={item.id} className="pending-thumb" onClick={() => setInspectItem(item)}>
                {isImg ? (
                  <img src={item.previewUrl} alt={item.name} />
                ) : isVid ? (
                  <video src={item.previewUrl} muted playsInline />
                ) : (
                  <div className="pending-doc">
                    <span>📄</span>
                    <small>{item.name}</small>
                  </div>
                )}

                {isVid && <span className="pending-vid-badge">▶</span>}

                {item.uploading && (
                  <div className="pending-overlay">
                    <div className="pending-ring-wrap">
                      <svg className="pending-ring-svg" width="42" height="42" viewBox="0 0 42 42">
                        <circle
                          className="pending-ring-bg"
                          cx="21"
                          cy="21"
                          r={RING_R}
                          fill="none"
                          strokeWidth="3.5"
                        />
                        <circle
                          className="pending-ring-fg"
                          cx="21"
                          cy="21"
                          r={RING_R}
                          fill="none"
                          strokeWidth="3.5"
                          strokeLinecap="round"
                          strokeDasharray={RING_C}
                          strokeDashoffset={dashOffset}
                        />
                      </svg>
                      <span className="pending-ring-pct">{pct}%</span>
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
      )}

      {audioItems.length > 0 && (
        <div className="pending-audio-box">
          <div className="pending-audio-list">
            {audioItems.map((item) => (
              <div key={item.id} className="pending-audio-row">
                <div className="pending-audio-inner">
                  {item.uploading ? (
                    <div className="pending-audio-uploading">
                      <div className="pending-bar" style={{ flex: 1 }}>
                        <div className="pending-bar-fill" style={{ width: `${item.progress}%` }} />
                      </div>
                      <span className="chat-voice-upload-pct">{item.progress}%</span>
                    </div>
                  ) : (
                    <AudioPlayer src={item.previewUrl} compact />
                  )}
                </div>

                <button
                  type="button"
                  className="pending-audio-remove"
                  onClick={() => onRemove(item.id)}
                  title="Удалить аудио"
                  aria-label="Удалить аудио"
                >
                  ✕
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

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
