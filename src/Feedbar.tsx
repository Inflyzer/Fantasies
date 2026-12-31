import React, { useEffect, useRef } from 'react';
import { type CategoryId } from './Types';
import { buildMenuShareUrl } from './Routes';
import { useShareCopy } from './Share';
import { useOutsideDismiss } from './Dismiss';

const CREATE_MENU_LABEL: Record<CategoryId, string> = {
  startups: 'Создать идею',
  travel: 'Создать маршрут',
  stories: 'Создать сюжет',
  fantasies: 'Создать фантазию',
};

const BackIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
    <line x1="19" y1="12" x2="5" y2="12" />
    <polyline points="12 19 5 12 12 5" />
  </svg>
);

const ChatBubbleIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
  </svg>
);

const PeopleIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
    <circle cx="9" cy="7" r="4" />
    <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
    <path d="M16 3.13a4 4 0 0 1 0 7.75" />
  </svg>
);

const StarIcon = ({ filled }: { filled: boolean }) => (
  <svg
    width="16"
    height="16"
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
    width="15"
    height="15"
    viewBox="0 0 24 24"
    fill={filled ? 'currentColor' : 'none'}
    stroke="currentColor"
    strokeWidth="2.2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
  </svg>
);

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

const PlusIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
    <line x1="12" y1="5" x2="12" y2="19" />
    <line x1="5" y1="12" x2="19" y2="12" />
  </svg>
);

const ForkIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="12" cy="18" r="3" />
    <circle cx="6" cy="6" r="3" />
    <circle cx="18" cy="6" r="3" />
    <path d="M18 9v1a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V9" />
    <path d="M12 12v3" />
  </svg>
);

const ShareIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
    <line x1="7" y1="17" x2="17" y2="7" />
    <polyline points="7 7 17 7 17 17" />
  </svg>
);

const CheckIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="20 6 9 17 4 12" />
  </svg>
);

const SearchIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="11" cy="11" r="7" />
    <line x1="21" y1="21" x2="16.65" y2="16.65" />
  </svg>
);

const SortIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M3 6h18" />
    <path d="M6 12h12" />
    <path d="M10 18h4" />
  </svg>
);

interface Props {
  category: CategoryId;
  path: string[];
  isRoot: boolean;
  shareTitle: string;
  searchOpen: boolean;
  searchQuery: string;
  totalCount: number;
  searchCounter: string;
  canSearch: boolean;
  menuOpen: boolean;
  subCount: number;
  isSubscribed: boolean;
  showUnreadDot: boolean;
  readyCount: number;
  isReady: boolean;
  bookmarkCount: number;
  isBookmarked: boolean;
  bookmarkDisabled: boolean;
  likeCount: number;
  isLiked: boolean;
  likeDisabled: boolean;
  onBack: () => void;
  onOpenChat: () => void;
  onOpenReady: () => void;
  onToggleBookmark: () => void;
  onToggleLike: () => void;
  onToggleMenu: () => void;
  onCloseMenu: () => void;
  onCreateOrBranch: () => void;
  onOpenSearch: () => void;
  onCloseSearch: () => void;
  onSearchQueryChange: (val: string) => void;
  onOpenSort: () => void;
}

export default function Feedbar(props: Props) {
  const menuRef = useOutsideDismiss(props.menuOpen, props.onCloseMenu);
  const searchInputRef = useRef<HTMLTextAreaElement>(null);
  const { isCopied, triggerShare } = useShareCopy();

  useEffect(() => {
    if (props.searchOpen) {
      searchInputRef.current?.focus();
    }
  }, [props.searchOpen]);

  const runMenuAction = (fn: () => void) => {
    props.onCloseMenu();
    fn();
  };

  if (props.searchOpen) {
    return (
      <div className="feed-top-bar">
        <button
          type="button"
          className="feed-bar-btn is-sq"
          onClick={props.onCloseSearch}
          aria-label="Закрыть поиск"
        >
          ✕
        </button>

        <div className="chat-search-field">
          <textarea
            ref={searchInputRef}
            rows={1}
            name="feed_filter_phrase"
            autoComplete="off"
            autoCorrect="off"
            spellCheck={false}
            enterKeyHint="search"
            data-form-type="other"
            data-lpignore="true"
            className="chat-search-input"
            placeholder={`Поиск (${props.totalCount})...`}
            value={props.searchQuery}
            onKeyDown={(e) => {
              if (e.key === 'Enter') e.preventDefault();
            }}
            onChange={(e) => {
              const clean = e.target.value
                .split(String.fromCharCode(13))
                .join(' ')
                .split(String.fromCharCode(10))
                .join(' ');
              props.onSearchQueryChange(clean);
            }}
          />
          {props.searchCounter && (
            <span className="chat-search-counter">{props.searchCounter}</span>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="feed-top-bar">
      <button
        type="button"
        className="feed-bar-btn is-sq"
        onClick={props.onBack}
        aria-label="Назад"
      >
        <BackIcon />
      </button>

      <button
        type="button"
        className={`feed-bar-btn ${props.isSubscribed ? 'is-subscribed' : ''}`}
        onClick={props.onOpenChat}
        aria-label="Чат"
      >
        <span className="chat-icon-wrap">
          <ChatBubbleIcon />
          {props.showUnreadDot && <span className="unread-dot" />}
        </span>
        <span>{props.subCount}</span>
      </button>

      <button
        type="button"
        className={`feed-bar-btn ${props.isReady ? 'is-ready' : ''}`}
        onClick={props.onOpenReady}
        title="Готовы к диалогу"
        aria-label="Готовы к диалогу"
      >
        <PeopleIcon />
        <span>{props.readyCount}</span>
      </button>

      <button
        type="button"
        className={`feed-bar-btn ${props.isBookmarked ? 'is-bookmarked' : ''}`}
        onClick={props.onToggleBookmark}
        disabled={props.bookmarkDisabled}
        title={props.isBookmarked ? 'Убрать из закладок' : 'В закладки'}
        aria-label={props.isBookmarked ? 'Убрать из закладок' : 'В закладки'}
      >
        <StarIcon filled={props.isBookmarked} />
        <span>{props.bookmarkCount}</span>
      </button>

      <button
        type="button"
        className={`feed-bar-btn ${props.isLiked ? 'is-liked' : ''}`}
        onClick={props.onToggleLike}
        disabled={props.likeDisabled}
        title={props.isLiked ? 'Убрать лайк' : 'Нравится'}
        aria-label={props.isLiked ? 'Убрать лайк' : 'Нравится'}
      >
        <HeartIcon filled={props.isLiked} />
        <span>{props.likeCount}</span>
      </button>

      <div ref={menuRef} className="chat-menu-anchor">
        <button
          type="button"
          className="feed-bar-btn is-sq"
          onClick={props.onToggleMenu}
          aria-label="Меню"
        >
          <ListIcon />
        </button>

        {props.menuOpen && (
          <div className="chat-dropdown-menu">
            <button
              type="button"
              className="chat-dropdown-item"
              onClick={() => runMenuAction(props.onCreateOrBranch)}
            >
              {props.isRoot ? <PlusIcon /> : <ForkIcon />}
              <span>{props.isRoot ? CREATE_MENU_LABEL[props.category] : 'Ответвиться'}</span>
            </button>

            <button
              type="button"
              className="chat-dropdown-item"
              onClick={() =>
                runMenuAction(() =>
                  triggerShare(buildMenuShareUrl(props.category, props.path), props.shareTitle)
                )
              }
            >
              {isCopied() ? <CheckIcon /> : <ShareIcon />}
              <span>{isCopied() ? 'Ссылка скопирована' : 'Поделиться'}</span>
            </button>

            <button
              type="button"
              className="chat-dropdown-item"
              disabled={!props.canSearch}
              onClick={() => runMenuAction(props.onOpenSearch)}
            >
              <SearchIcon />
              <span>Поиск</span>
            </button>

            <button
              type="button"
              className="chat-dropdown-item"
              disabled={!props.canSearch}
              onClick={() => runMenuAction(props.onOpenSort)}
            >
              <SortIcon />
              <span>Сортировка</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
