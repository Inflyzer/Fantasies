import React from 'react';
import { type CategoryId } from './Types';
import { buildMenuShareUrl } from './Routes';
import { useShareCopy } from './Share';

export interface FeedCardItem {
  text: string;
  cardComboKey: string;
  nextCount: number;
  targetPath: string[];
}

interface Props {
  category: CategoryId;
  card: FeedCardItem;
  viewsCount: number;
  likesCount: number;
  isLiked: boolean;
  isLiking: boolean;
  isBookmarked: boolean;
  isBookmarking: boolean;
  onSelect: (text: string) => void;
  onToggleLike: (e: React.MouseEvent, targetComboKey: string) => void;
  onToggleBookmark: (e: React.MouseEvent, targetComboKey: string) => void;
}

export default function FeedCard({
  category,
  card,
  viewsCount,
  likesCount,
  isLiked,
  isLiking,
  isBookmarked,
  isBookmarking,
  onSelect,
  onToggleLike,
  onToggleBookmark,
}: Props) {
  const { isCopied, triggerShare } = useShareCopy();

  const handleShare = (e: React.MouseEvent) => {
    e.stopPropagation();
    triggerShare(buildMenuShareUrl(category, card.targetPath), card.targetPath.join(' + '));
  };

  return (
    <div
      className={`word-card ${card.nextCount === 0 ? 'last' : ''} ${card.text.length > 25 ? 'long-text' : ''}`}
      onClick={() => onSelect(card.text)}
    >
      <span className="word-card-text">{card.text}</span>

      <div className="word-card-footer">
        {card.nextCount > 0 && (
          <span className="card-meta-pill">↳ {card.nextCount}</span>
        )}

        <span className="card-meta-pill" title="Уникальные посетители">
          👁️ {viewsCount}
        </span>

        <button
          type="button"
          className="card-meta-pill card-share-btn"
          onClick={handleShare}
          title="Поделиться веткой"
        >
          {isCopied() ? '✓' : '↗'}
        </button>

        <button
          type="button"
          className={`card-meta-pill card-bookmark-btn ${isBookmarked ? 'bookmarked' : ''}`}
          onClick={(e) => onToggleBookmark(e, card.cardComboKey)}
          disabled={isBookmarking}
          title={isBookmarked ? 'Убрать из закладок' : 'В закладки'}
        >
          {isBookmarked ? '★' : '☆'}
        </button>

        <button
          type="button"
          className={`card-meta-pill card-like-btn ${isLiked ? 'liked' : ''}`}
          onClick={(e) => onToggleLike(e, card.cardComboKey)}
          disabled={isLiking}
        >
          {isLiked ? '❤️' : '🤍'} {likesCount}
        </button>
      </div>
    </div>
  );
}
