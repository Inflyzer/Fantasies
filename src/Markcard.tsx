import React from 'react';
import { CATEGORIES_META } from './Catalog';
import { buildMenuShareUrl } from './Routes';
import { useShareCopy } from './Share';
import { type BookmarkItem } from './Marks';

interface Props {
  item: BookmarkItem;
  onOpen: (item: BookmarkItem) => void;
  onRemove: (e: React.MouseEvent, item: BookmarkItem) => void;
}

export default function Markcard({ item, onOpen, onRemove }: Props) {
  const { isCopied, triggerShare } = useShareCopy();
  const isFinal = item.nextCount === 0;
  const cat = CATEGORIES_META[item.category];
  const uid = `${item.category}_${item.comboKey}`;
  const shareTitle = item.words.length > 0 ? item.words.join(' + ') : cat.title;

  const handleShare = (e: React.MouseEvent) => {
    e.stopPropagation();
    triggerShare(buildMenuShareUrl(item.category, item.words), shareTitle, uid);
  };

  return (
    <div
      className={`fantasy-item chat-room-card ${cat.themeClass} ${isFinal ? 'final-bookmark' : ''}`}
      onClick={() => onOpen(item)}
    >
      <div className="cat-badge-row">
        <span className="cat-badge-pill">
          {cat.icon} {cat.title}
        </span>
      </div>

      <div className="chat-room-top">
        <div className="crumb-pills-list" style={{ justifyContent: 'flex-start' }}>
          {item.displayWords.map((w, i) => (
            <span key={i} className={`crumb-subpill ${isFinal ? 'final-subpill' : ''}`}>
              {w}
            </span>
          ))}
        </div>
      </div>

      <div className="chat-room-footer" style={{ justifyContent: isFinal ? 'center' : 'flex-end' }}>
        {item.nextCount > 0 && (
          <div className="room-stat-pill">
            <span>↳ {item.nextCount}</span>
          </div>
        )}

        <button
          type="button"
          className="room-action-btn room-hide-btn"
          onClick={(e) => onRemove(e, item)}
          title="Удалить из закладок"
        >
          ✕
        </button>

        <button
          type="button"
          className="room-action-btn room-share-btn"
          onClick={handleShare}
          title="Поделиться веткой"
        >
          {isCopied(uid) ? '✓' : '↗'}
        </button>
      </div>
    </div>
  );
}
