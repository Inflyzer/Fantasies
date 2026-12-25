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
        <button type="button" className="btn-ghost chat-back-btn" onClick={onBack}>
          ← Назад
        </button>
        <div className="breadcrumbs" style={{ flex: 1 }}>
          {catMeta.icon} Общий чат
        </div>
        <button type="button" className="btn-ghost chat-home-btn" onClick={onGoHome} title="В главное меню">
          ⌂
        </button>
      </div>
    );
  }

  return (
    <>
      <div className="breadcrumbs breadcrumbs-pills">
        <div className="crumb-pills-list">
          {path.map((step, idx) => (
            <span key={idx} className="crumb-subpill">
              {step}
            </span>
          ))}
        </div>
      </div>

      <div className="chat-top-bar">
        <button type="button" className="btn-ghost chat-back-btn" onClick={onBack}>
          ← Назад
        </button>
        <button type="button" className="btn-ghost chat-home-btn" onClick={onGoHome} title="В главное меню">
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
