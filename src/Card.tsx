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
  subCount: number;
  isSubscribed: boolean;
  hasUnread: boolean;
  readyCount: number;
  isReady: boolean;
  likeCount: number;
  isLiked: boolean;
  isLiking: boolean;
  bookmarkCount: number;
  isBookmarked: boolean;
  isBookmarking: boolean;
  shareCount: number;
  onSelect: (text: string) => void;
  onOpenChat: (e: React.MouseEvent, card: FeedCardItem) => void;
  onOpenReady: (e: React.MouseEvent, card: FeedCardItem) => void;
  onToggleLike: (e: React.MouseEvent, targetComboKey: string) => void;
  onToggleBookmark: (e: React.MouseEvent, targetComboKey: string) => void;
  onRecordShare: (targetComboKey: string) => void;
}

const ChatIcon = () => (
  <svg
    width="13"
    height="13"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2.2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
  </svg>
);

const PeopleIcon = () => (
  <svg
    width="13"
    height="13"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2.2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
    <circle cx="9" cy="7" r="4" />
    <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
    <path d="M16 3.13a4 4 0 0 1 0 7.75" />
  </svg>
);

const StarIcon = ({ filled }: { filled: boolean }) => (
  <svg
    width="13"
    height="13"
    viewBox="0 0 24 24"
    fill={filled ? 'currentColor' : 'none'}
    stroke="currentColor"
    strokeWidth="2.2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
  </svg>
);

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
  subCount,
  isSubscribed,
  hasUnread,
  readyCount,
  isReady,
  likeCount,
  isLiked,
  isLiking,
  bookmarkCount,
  isBookmarked,
  isBookmarking,
  shareCount,
  onSelect,
  onOpenChat,
  onOpenReady,
  onToggleLike,
  onToggleBookmark,
  onRecordShare,
}: Props) {
  const { isCopied, triggerShare } = useShareCopy();

  const handleShare = (e: React.MouseEvent) => {
    e.stopPropagation();
    onRecordShare(card.cardComboKey);
    triggerShare(buildMenuShareUrl(category, card.targetPath), card.targetPath.join(' + '));
  };

  return (
    <div
      className={`word-card ${card.nextCount === 0 ? 'last' : ''} ${card.text.length > 25 ? 'long-text' : ''}`}
      onClick={() => onSelect(card.text)}
    >
      <span className="word-card-text">{card.text}</span>

      <div className="word-card-footer">
        <span className={`card-meta-pill ${card.nextCount === 0 ? 'is-empty-branch' : ''}`}>
          ↳ {card.nextCount}
        </span>

        <button
          type="button"
          className={`card-meta-pill card-chat-btn ${isSubscribed ? 'is-subscribed' : ''}`}
          onClick={(e) => onOpenChat(e, card)}
          title="Чат ветки"
        >
          <span className="chat-icon-wrap">
            <ChatIcon />
            {hasUnread && <span className="unread-dot" />}
          </span>
          <span>{subCount}</span>
        </button>

        <button
          type="button"
          className={`card-meta-pill card-ready-btn ${isReady ? 'is-ready' : ''}`}
          onClick={(e) => onOpenReady(e, card)}
          title="Готовы к диалогу"
        >
          <PeopleIcon />
          <span>{readyCount}</span>
        </button>

        <button
          type="button"
          className={`card-meta-pill card-bookmark-btn ${isBookmarked ? 'bookmarked' : ''}`}
          onClick={(e) => onToggleBookmark(e, card.cardComboKey)}
          disabled={isBookmarking}
          title={isBookmarked ? 'Убрать из закладок' : 'В закладки'}
        >
          <StarIcon filled={isBookmarked} />
          <span>{bookmarkCount}</span>
        </button>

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
          <span>{isCopied() ? '✓' : '↗'}</span>
          <span>{shareCount}</span>
        </button>
      </div>
    </div>
  );
}
