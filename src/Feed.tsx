import React, { useState, useMemo, useEffect } from 'react';
import { type CategoryId, type Fantasy } from './Types';
import { CATEGORIES_META } from './Catalog';
import { buildMenuShareUrl } from './Routes';
import { useShareCopy } from './Share';
import { norm, getComboKey, getCardsForPath, isCategoryRootKey } from './Tree';
import { resolveDisplayWords } from './Stats';
import { useFeedStats } from './Feedhook';
import { useBranchBookmarks } from './Markhook';
import { useBranchLikes } from './Likehook';
import Chat from './Chat';
import FeedCard from './Card';
import ReadyScreen from './Ready';

interface Props {
  category: CategoryId;
  fantasies: Fantasy[];
  currentAuthor: string;
  loading: boolean;
  error: string;
  path: string[];
  sharedChatKey?: string | null;
  onOpenChatKey?: (key: string) => void;
  onUnreadChanged?: () => void;
  onCloseSharedChat?: () => void;
  onPathChange: (nextPath: string[]) => void;
  onGoHub: () => void;
  onRetry: () => void;
  onCreateNew: () => void;
  onContinueBranch: () => void;
}

const PlusIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
    <line x1="12" y1="5" x2="12" y2="19" />
    <line x1="5" y1="12" x2="19" y2="12" />
  </svg>
);

const ForkIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="12" cy="18" r="3" />
    <circle cx="6" cy="6" r="3" />
    <circle cx="18" cy="6" r="3" />
    <path d="M18 9v1a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V9" />
    <path d="M12 12v3" />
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

export default function Feed({
  category, fantasies, currentAuthor, loading, error, path, sharedChatKey = null,
  onOpenChatKey, onUnreadChanged, onCloseSharedChat, onPathChange, onGoHub, onRetry, onCreateNew, onContinueBranch,
}: Props) {
  const [searchQuery, setSearchQuery] = useState('');
  const [readyOpen, setReadyOpen] = useState(() => Boolean(window.history.state?.__readyDialogScreen));
  const { isCopied, triggerShare } = useShareCopy();

  useEffect(() => {
    const syncReadyFromHistory = () => {
      if (window.history.state?.__readyDialogScreen) {
        setReadyOpen(true);
      }
    };
    window.addEventListener('popstate', syncReadyFromHistory);
    return () => window.removeEventListener('popstate', syncReadyFromHistory);
  }, []);

  const catMeta = CATEGORIES_META[category];
  const comboKey = useMemo(() => getComboKey(path, category), [path, category]);

  const sharedChatWords = useMemo(() => {
    if (!sharedChatKey || isCategoryRootKey(sharedChatKey)) return [];
    return resolveDisplayWords(sharedChatKey.split('|||').filter(Boolean), fantasies);
  }, [sharedChatKey, fantasies]);

  const currentCards = useMemo(() => {
    if (sharedChatKey !== null) return [];
    return getCardsForPath(fantasies, path).map((card) => {
      const nextPath = [...path, card.text];
      return {
        ...card,
        cardComboKey: getComboKey(nextPath, category),
        nextCount: getCardsForPath(fantasies, nextPath).length,
        targetPath: nextPath,
      };
    });
  }, [fantasies, path, sharedChatKey, category]);

  const cardKeys = useMemo(() => currentCards.map((c) => c.cardComboKey), [currentCards]);
  const allLikeKeys = useMemo(
    () => (comboKey ? [comboKey, ...cardKeys] : cardKeys),
    [comboKey, cardKeys]
  );

  const { likesMap, togglingKey: likingKey, toggleLike } = useBranchLikes(
    category,
    allLikeKeys,
    currentAuthor,
    sharedChatKey !== null
  );

  const { bookmarkedSet, bookmarkingKey, toggleBookmark } = useBranchBookmarks(
    category,
    comboKey,
    cardKeys,
    currentAuthor,
    path.length > 0,
    sharedChatKey !== null
  );

  const {
    subCount, isSubscribed, unreadCount, setUnreadCount, readyCount, isReady, readyToggling, toggleReady,
  } = useFeedStats(category, comboKey, currentAuthor, path.length > 0, sharedChatKey !== null);

  const filteredCards = useMemo(() => {
    const q = norm(searchQuery);
    return q ? currentCards.filter((c) => norm(c.text).includes(q)) : currentCards;
  }, [currentCards, searchQuery]);

  const updatePath = (nextPath: string[]) => {
    setReadyOpen(false);
    onPathChange(nextPath);
    setSearchQuery('');
  };

  if (sharedChatKey !== null) {
    return (
      <Chat
        category={category}
        path={sharedChatWords}
        currentAuthor={currentAuthor}
        onRead={() => { setUnreadCount(0); onUnreadChanged?.(); }}
        onClose={() => {
          setUnreadCount(0);
          onPathChange(sharedChatWords);
          onCloseSharedChat?.();
        }}
        onGoHome={() => {
          setUnreadCount(0);
          setSearchQuery('');
          onGoHub();
        }}
      />
    );
  }

  const isRoot = path.length === 0;
  const isBranchFinished = !loading && !error && !isRoot && currentCards.length === 0;
  const isCurrentBookmarked = bookmarkedSet.has(comboKey);
  const currentLike = likesMap[comboKey] || { count: 0, liked: false };
  const showUnreadDot = isSubscribed && unreadCount > 0;
  const shareTitle = isRoot ? catMeta.title : path.join(' + ');

  return (
    <div className="feed-container">
      {isBranchFinished ? (
        <div className="final-chain-card">
          <div className="crumb-pills-list">
            {path.map((step, idx) => <span key={idx} className="crumb-subpill final-subpill">{step}</span>)}
          </div>
        </div>
      ) : isRoot ? (
        <div className="breadcrumbs">{catMeta.icon} {catMeta.title}</div>
      ) : (
        <div className="breadcrumbs breadcrumbs-pills">
          <div className="crumb-pills-list">
            {path.map((step, idx) => <span key={idx} className="crumb-subpill">{step}</span>)}
          </div>
        </div>
      )}

      {isRoot ? (
        <div className="nav-actions">
          <button type="button" className="btn-ghost nav-btn" onClick={onGoHub}>
            ← В главное меню
          </button>
        </div>
      ) : (
        <div className="nav-actions">
          <button type="button" className="btn-ghost nav-btn" onClick={() => updatePath(path.slice(0, -1))}>← Назад</button>
          <button type="button" className="btn-ghost nav-btn" onClick={() => updatePath([])}>В меню категории</button>
        </div>
      )}

      <div className="branch-top-actions">
        {isRoot ? (
          <button
            type="button"
            className="btn-ghost grab-branch-btn"
            onClick={onCreateNew}
            title={catMeta.createLabel}
            aria-label={catMeta.createLabel}
          >
            <PlusIcon />
          </button>
        ) : (
          <button
            type="button"
            className="btn-ghost grab-branch-btn"
            onClick={onContinueBranch}
            title="Забрать и продолжить ветку"
            aria-label="Забрать и продолжить ветку"
          >
            <ForkIcon />
          </button>
        )}

        <button
          type="button"
          className={`btn-ghost open-chat-btn ${isSubscribed ? 'is-subscribed' : ''}`}
          onClick={() => {
            setUnreadCount(0);
            onOpenChatKey?.(comboKey);
          }}
          aria-label="Чат"
        >
          <span className="chat-icon-wrap">
            <ChatBubbleIcon />
            {showUnreadDot && <span className="unread-dot" />}
          </span>
          <span>{subCount}</span>
        </button>

        <button
          type="button"
          className={`btn-ghost ready-branch-btn ${isReady ? 'is-ready' : ''}`}
          onClick={() => setReadyOpen(true)}
          title="Готовы к диалогу"
        >
          <PeopleIcon />
          <span>{readyCount}</span>
        </button>

        <button
          type="button"
          className={`btn-ghost like-branch-btn ${currentLike.liked ? 'is-liked' : ''}`}
          onClick={() => toggleLike(comboKey)}
          disabled={likingKey === comboKey}
          title={currentLike.liked ? 'Убрать лайк' : 'Нравится'}
        >
          <HeartIcon filled={currentLike.liked} />
          {currentLike.count > 0 && <span>{currentLike.count}</span>}
        </button>

        <button
          type="button"
          className="btn-ghost share-branch-btn"
          onClick={() => triggerShare(buildMenuShareUrl(category, path), shareTitle)}
          title="Поделиться"
        >
          {isCopied() ? '✓' : '↗'}
        </button>

        <button
          type="button"
          className={`btn-ghost bookmark-branch-btn ${isCurrentBookmarked ? 'bookmarked' : ''}`}
          onClick={() => toggleBookmark(comboKey)}
          disabled={bookmarkingKey === comboKey}
          title={isCurrentBookmarked ? 'Убрать из закладок' : 'В закладки'}
        >
          {isCurrentBookmarked ? '★' : '☆'}
        </button>
      </div>

      {!loading && !error && currentCards.length > 0 && (
        <div className="search-box">
          <textarea
            rows={1}
            name="feed_filter_phrase"
            autoComplete="off"
            autoCorrect="off"
            spellCheck={false}
            enterKeyHint="search"
            data-form-type="other"
            data-lpignore="true"
            className="input search-input"
            placeholder={`Поиск в этой категории (${currentCards.length})...`}
            value={searchQuery}
            onKeyDown={(e) => {
              if (e.key === 'Enter') e.preventDefault();
            }}
            onChange={(e) => setSearchQuery(e.target.value.replace(/[\r\n]+/g, ' '))}
          />
          {searchQuery && <button type="button" className="search-clear-btn" onClick={() => setSearchQuery('')}>×</button>}
        </div>
      )}

      {loading ? (
        <p className="empty-text">Загружаем...</p>
      ) : error ? (
        <div style={{ textAlign: 'center' }}>
          <p className="error-text">Ошибка: {error}</p>
          <button className="btn-ghost" style={{ marginTop: 10 }} onClick={onRetry}>Повторить загрузку</button>
        </div>
      ) : currentCards.length === 0 ? (
        isRoot ? (
          <p className="empty-text">В этой категории пока пусто. Нажми «+» сверху!</p>
        ) : (
          <div className="void-empty-state">Больше пока нет</div>
        )
      ) : filteredCards.length === 0 ? (
        <p className="empty-text">По запросу «{searchQuery}» ничего не найдено</p>
      ) : (
        <div className="cards-list">
          {filteredCards.map((card) => {
            const cardLike = likesMap[card.cardComboKey] || { count: 0, liked: false };
            return (
              <FeedCard
                key={norm(card.text)}
                category={category}
                card={card}
                likeCount={cardLike.count}
                isLiked={cardLike.liked}
                isLiking={likingKey === card.cardComboKey}
                isBookmarked={bookmarkedSet.has(card.cardComboKey)}
                isBookmarking={bookmarkingKey === card.cardComboKey}
                onSelect={(word) => updatePath([...path, word])}
                onToggleLike={(e, targetKey) => toggleLike(targetKey, e)}
                onToggleBookmark={(e, targetKey) => toggleBookmark(targetKey, e)}
              />
            );
          })}
        </div>
      )}

      {readyOpen && (
        <ReadyScreen
          category={category}
          path={path}
          comboKey={comboKey}
          currentAuthor={currentAuthor}
          isReady={isReady}
          readyToggling={readyToggling}
          onToggleReady={toggleReady}
          onClose={() => setReadyOpen(false)}
        />
      )}
    </div>
  );
}
