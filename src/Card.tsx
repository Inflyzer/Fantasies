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
  likeCount: number;
  isLiked: boolean;
  isLiking: boolean;
  bookmarkCount: number;
  isBookmarked: boolean;
  isBookmarking: boolean;
  onSelect: (text: string) => void;
  onToggleLike: (e: React.MouseEvent, targetComboKey: string) => void;
  onToggleBookmark: (e: React.MouseEvent, targetComboKey: string) => void;
}

const HeartIcon = ({ filled }: { filled: boolean }) => (
  <svg
    width="13"
    height="13"
    viewBox="0 0 24 24"
    fill={filled ? 'currentColor' : 'none'}
    stroke="currentColor"
    strokeWidth="2.3"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
  </svg>
);

export default function FeedCard({
  category,
  card,
  likeCount,
  isLiked,
  isLiking,
  bookmarkCount,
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

        <button
          type="button"
          className={`card-meta-pill card-like-btn ${isLiked ? 'is-liked' : ''}`}
          onClick={(e) => onToggleLike(e, card.cardComboKey)}
          disabled={isLiking}
          title={isLiked ? 'Убрать лайк' : 'Нравится'}
        >
          <HeartIcon filled={isLiked} />
          <span>{likeCount}</span>
        </button>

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
          <span>{isBookmarked ? '★' : '☆'}</span>
          <span>{bookmarkCount}</span>
        </button>
      </div>
    </div>
  );
}
