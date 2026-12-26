import React, { useState } from 'react';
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
  onToggleSub: () => void;
  onToggleLike: () => void;
  onOpenSearch: () => void;
  onDeleteChat: () => void;
}

const ListIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
    <line x1="8" y1="6" x2="21" y2="6" />
    <line x1="8" y1="12" x2="21" y2="12" />
    <line x1="8" y1="18" x2="21" y2="18" />
    <circle cx="4" cy="6" r="1" fill="currentColor" stroke="none" />
    <circle cx="4" cy="12" r="1" fill="currentColor" stroke="none" />
    <circle cx="4" cy="18" r="1" fill="currentColor" stroke="none" />
  </svg>
);

const SearchIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="11" cy="11" r="7" />
    <line x1="21" y1="21" x2="16.65" y2="16.65" />
  </svg>
);

const TrashIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="3 6 5 6 21 6" />
    <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
    <path d="M10 11v6M14 11v6" />
  </svg>
);

export default function ChatHeader({
  category,
  path,
  isSubscribed,
  subLoading,
  likesCount,
  isLiked,
  likeDisabled,
  onBack,
  onToggleSub,
  onToggleLike,
  onOpenSearch,
  onDeleteChat,
}: Props) {
  const { isCopied, triggerShare } = useShareCopy();
  const [menuOpen, setMenuOpen] = useState(false);
  const catMeta = CATEGORIES_META[category];

  const runMenuAction = (fn: () => void) => {
    setMenuOpen(false);
    fn();
  };

  if (path.length === 0) {
    return (
      <>
        {menuOpen && (
          <div
            className="chat-menu-backdrop"
            onTouchStart={(e) => e.stopPropagation()}
            onMouseDown={(e) => e.stopPropagation()}
            onClick={() => setMenuOpen(false)}
          />
        )}

        <div className="chat-top-bar">
          <button
            type="button"
            className="btn-ghost chat-back-btn"
            onClick={() => {
              setMenuOpen(false);
              onBack();
            }}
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

          <div className="chat-menu-anchor">
            <button
              type="button"
              className="btn-ghost chat-home-btn"
              onClick={() => setMenuOpen((v) => !v)}
              aria-label="Меню чата"
            >
              <ListIcon />
            </button>

            {menuOpen && (
              <div className="chat-dropdown-menu">
                <button
                  type="button"
                  className="chat-dropdown-item"
                  onClick={() => runMenuAction(onOpenSearch)}
                >
                  <SearchIcon />
                  <span>Поиск</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </>
    );
  }

  return (
    <>
      {menuOpen && (
        <div
          className="chat-menu-backdrop"
          onTouchStart={(e) => e.stopPropagation()}
          onMouseDown={(e) => e.stopPropagation()}
          onClick={() => setMenuOpen(false)}
        />
      )}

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
          onClick={() => {
            setMenuOpen(false);
            onBack();
          }}
          aria-label="Назад"
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
            <line x1="19" y1="12" x2="5" y2="12" />
            <polyline points="12 19 5 12 12 5" />
          </svg>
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

        <div className="chat-menu-anchor">
          <button
            type="button"
            className="btn-ghost chat-home-btn"
            onClick={() => setMenuOpen((v) => !v)}
            aria-label="Меню чата"
          >
            <ListIcon />
          </button>

          {menuOpen && (
            <div className="chat-dropdown-menu">
              <button
                type="button"
                className="chat-dropdown-item"
                onClick={() => runMenuAction(onOpenSearch)}
              >
                <SearchIcon />
                <span>Поиск</span>
              </button>

              {isSubscribed && (
                <button
                  type="button"
                  className="chat-dropdown-item is-danger"
                  onClick={() => runMenuAction(onDeleteChat)}
                >
                  <TrashIcon />
                  <span>Удалить чат</span>
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </>
  );
}
