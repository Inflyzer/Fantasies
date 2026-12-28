import React, { useState, useMemo } from 'react';
import { type CategoryId, type Fantasy } from './Types';
import { CATEGORIES_META } from './Catalog';
import { buildMenuShareUrl } from './Routes';
import { useShareCopy } from './Share';
import { norm, getComboKey, getCardsForPath } from './Tree';
import { resolveDisplayWords } from './Stats';
import { useFeedStats } from './Feedhook';
import { useBranchBookmarks } from './Markhook';
import Chat from './Chat';
import FeedCard from './Card';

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

export default function Feed({
  category, fantasies, currentAuthor, loading, error, path, sharedChatKey = null,
  onOpenChatKey, onUnreadChanged, onCloseSharedChat, onPathChange, onGoHub, onRetry, onCreateNew, onContinueBranch,
}: Props) {
  const [searchQuery, setSearchQuery] = useState('');
  const { isCopied, triggerShare } = useShareCopy();

  const catMeta = CATEGORIES_META[category];
  const comboKey = useMemo(() => getComboKey(path), [path]);

  const sharedChatWords = useMemo(() => {
    if (!sharedChatKey || sharedChatKey === '__GLOBAL__') return [];
    return resolveDisplayWords(sharedChatKey.split('|||').filter(Boolean), fantasies);
  }, [sharedChatKey, fantasies]);

  const currentCards = useMemo(() => {
    if (sharedChatKey !== null) return [];
    return getCardsForPath(fantasies, path).map((card) => {
      const nextPath = [...path, card.text];
      return {
        ...card,
        cardComboKey: getComboKey(nextPath),
        nextCount: getCardsForPath(fantasies, nextPath).length,
        targetPath: nextPath,
      };
    });
  }, [fantasies, path, sharedChatKey]);

  const cardKeys = useMemo(() => currentCards.map((c) => c.cardComboKey), [currentCards]);

  const { bookmarkedSet, bookmarkingKey, toggleBookmark } = useBranchBookmarks(
    category,
    comboKey,
    cardKeys,
    currentAuthor,
    path.length > 0,
    sharedChatKey !== null
  );

  const {
    msgCount, unreadCount, setUnreadCount, likesCount, isLiked, viewsCount, liking,
    toggleLike, cardLikesMap, cardViewsMap, likingCardKey, toggleCardLike,
  } = useFeedStats(category, comboKey, cardKeys, currentAuthor, path.length > 0, sharedChatKey !== null);

  const filteredCards = useMemo(() => {
    const q = norm(searchQuery);
    return q ? currentCards.filter((c) => norm(c.text).includes(q)) : currentCards;
  }, [currentCards, searchQuery]);

  const updatePath = (nextPath: string[]) => {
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

  const isBranchFinished = !loading && !error && path.length > 0 && currentCards.length === 0;
  const isCurrentBookmarked = bookmarkedSet.has(comboKey);

  return (
    <div className="feed-container">
      {isBranchFinished ? (
        <div className="final-chain-card">
          <div className="crumb-pills-list">
            {path.map((step, idx) => <span key={idx} className="crumb-subpill final-subpill">{step}</span>)}
          </div>
        </div>
      ) : path.length === 0 ? (
        <div className="breadcrumbs">{catMeta.icon} {catMeta.title}</div>
      ) : (
        <div className="breadcrumbs breadcrumbs-pills">
          <div className="crumb-pills-list">
            {path.map((step, idx) => <span key={idx} className="crumb-subpill">{step}</span>)}
          </div>
        </div>
      )}

      {path.length === 0 ? (
        <div className="nav-actions">
          <button type="button" className="btn-ghost nav-btn" onClick={onGoHub}>
            ← В главное меню
          </button>
          <button type="button" className="btn-pink nav-btn" style={{ padding: '10px 12px', fontSize: 13 }} onClick={onCreateNew}>
            {catMeta.createLabel}
          </button>
        </div>
      ) : (
        <div className="nav-actions">
          <button type="button" className="btn-ghost nav-btn" onClick={() => updatePath(path.slice(0, -1))}>← Назад</button>
          <button type="button" className="btn-ghost nav-btn" onClick={() => updatePath([])}>В меню категории</button>
        </div>
      )}

      <div className="branch-top-actions">
        {path.length > 0 && (
          <button type="button" className="btn-ghost grab-branch-btn" onClick={onContinueBranch}>Забрать</button>
        )}
        <button
          className="btn-ghost open-chat-btn"
          onClick={() => {
            setUnreadCount(0);
            onOpenChatKey?.(comboKey);
          }}
        >
          <span>{path.length === 0 ? 'Общий чат' : 'Чат'}</span>
          {msgCount > 0 && <span className="chat-total-muted">{msgCount}</span>}
          {unreadCount > 0 && <span className="unread-pill">{unreadCount}</span>}
        </button>
        {path.length > 0 && (
          <>
            <div className="btn-ghost like-branch-btn" style={{ cursor: 'default' }} title="Уникальные посетители">
              👁️ {viewsCount}
            </div>
            <button
              type="button"
              className="btn-ghost share-branch-btn"
              onClick={() => triggerShare(buildMenuShareUrl(category, path), path.join(' + '))}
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
            <button type="button" className={`btn-ghost like-branch-btn ${isLiked ? 'liked' : ''}`} onClick={toggleLike} disabled={liking}>
              {isLiked ? '❤️' : '🤍'} {likesCount}
            </button>
          </>
        )}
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
            onChange={(e) => setSearchQuery(e.target.value.replace(/\r?\n/g, ' '))}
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
        path.length === 0 ? (
          <p className="empty-text">В этой категории пока пусто. Нажми «{catMeta.createLabel}»!</p>
        ) : (
          <div className="void-empty-state">Больше пока нет</div>
        )
      ) : filteredCards.length === 0 ? (
        <p className="empty-text">По запросу «{searchQuery}» ничего не найдено</p>
      ) : (
        <div className="cards-list">
          {filteredCards.map((card) => {
            const likeInfo = cardLikesMap.get(card.cardComboKey) || { count: 0, liked: false };
            const viewsCountCard = cardViewsMap.get(card.cardComboKey) ?? 0;
            return (
              <FeedCard
                key={norm(card.text)}
                category={category}
                card={card}
                viewsCount={viewsCountCard}
                likesCount={likeInfo.count}
                isLiked={likeInfo.liked}
                isLiking={likingCardKey === card.cardComboKey}
                isBookmarked={bookmarkedSet.has(card.cardComboKey)}
                isBookmarking={bookmarkingKey === card.cardComboKey}
                onSelect={(word) => updatePath([...path, word])}
                onToggleLike={toggleCardLike}
                onToggleBookmark={(e, targetKey) => toggleBookmark(targetKey, e)}
              />
            );
          })}
        </div>
      )}
    </div>
  );
}
