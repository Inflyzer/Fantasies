import React from 'react';
import { type CategoryId } from './Types';
import { CATEGORIES_META } from './Catalog';
import { buildChatShareUrl } from './Routes';
import { useShareCopy } from './Share';

interface Props {
  category: CategoryId;
  path: string[];
  isSubscribed: boolean;
  subLoading: boolean;
  likesCount: number;
  isLiked: boolean;
  likeDisabled: boolean;
  onBack: () => void;
  onGoHome: () => void;
  onToggleSub: () => void;
  onToggleLike: () => void;
}

export default function ChatHeader({
  category,
  path,
  isSubscribed,
  subLoading,
  likesCount,
  isLiked,
  likeDisabled,
  onBack,
  onGoHome,
  onToggleSub,
  onToggleLike,
}: Props) {
  const { isCopied, triggerShare } = useShareCopy();
  const catMeta = CATEGORIES_META[category];

  if (path.length === 0) {
    return (
      <div className="chat-top-bar">
        <button
          type="button"
          className="btn-ghost chat-back-btn"
          onClick={onBack}
          aria-label="Назад"
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
            <line x1="19" y1="12" x2="5" y2="12" />
            <polyline points="12 19 5 12 12 5" />
          </svg>
        </button>
        <div className="chat-top-title">
          <span>{catMeta.icon}</span>
          <span>Общий чат</span>
        </div>
        <button
          type="button"
          className="btn-ghost chat-home-btn"
          onClick={onGoHome}
          title="В главное меню"
          aria-label="В главное меню"
        >
          ⌂
        </button>
      </div>
    );
  }

  return (
    <>
      <div className="breadcrumbs breadcrumbs-pills chat-crumbs-strip">
        <div className="crumb-pills-list">
          {path.map((step, idx) => (
            <span key={idx} className="crumb-subpill">
              {step}
            </span>
          ))}
        </div>
      </div>

      <div className="chat-top-bar">
        <button
          type="button"
          className="btn-ghost chat-back-btn"
          onClick={onBack}
          aria-label="Назад"
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
            <line x1="19" y1="12" x2="5" y2="12" />
            <polyline points="12 19 5 12 12 5" />
          </svg>
        </button>
        <button
          type="button"
          className="btn-ghost chat-home-btn"
          onClick={onGoHome}
          title="В главное меню"
          aria-label="В главное меню"
        >
          ⌂
        </button>
        <button
          type="button"
          className={`btn-ghost chat-sub-inline-btn ${isSubscribed ? 'subscribed' : ''}`}
          onClick={onToggleSub}
          disabled={subLoading}
        >
          {subLoading ? '...' : isSubscribed ? '🔕' : '🔔'}
        </button>
        <button
          type="button"
          className="btn-ghost chat-top-share"
          onClick={() => triggerShare(buildChatShareUrl(category, path), `Чат: ${path.join(' + ')}`)}
          title="Поделиться чатом"
        >
          {isCopied() ? '✓' : '↗'}
        </button>
        <button
          type="button"
          className={`btn-ghost chat-top-like ${isLiked ? 'liked' : ''}`}
          onClick={onToggleLike}
          disabled={likeDisabled}
        >
          {isLiked ? '❤️' : '🤍'} {likesCount}
        </button>
      </div>
    </>
  );
}
