import React, { useState, useMemo, useEffect, useCallback } from 'react';
import { supabase } from './Db';
import { type Fantasy } from './Edit';
import { norm, getComboKey, getCardsForPath } from './Tree';
import { buildMenuShareUrl, useShareCopy, CATEGORIES_META, type CategoryId } from './Link';
import { resolveDisplayWords } from './Stats';
import { useFeedStats } from './Hook';
import { type ForwardTarget, type PendingForwardBatch } from './ChatTypes';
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
  initialForward?: PendingForwardBatch | null;
  onOpenChatKey?: (key: string) => void;
  onUnreadChanged?: () => void;
  onCloseSharedChat?: () => void;
  onPathChange: (nextPath: string[]) => void;
  onGoHub: () => void;
  onRetry: () => void;
  onCreateNew: () => void;
  onContinueBranch: () => void;
  onNavigateForward?: (target: ForwardTarget, batch: PendingForwardBatch) => void;
}

export default function Feed({
  category,
  fantasies,
  currentAuthor,
  loading,
  error,
  path,
  sharedChatKey = null,
  initialForward = null,
  onOpenChatKey,
  onUnreadChanged,
  onCloseSharedChat,
  onPathChange,
  onGoHub,
  onRetry,
  onCreateNew,
  onContinueBranch,
  onNavigateForward,
}: Props) {
  const [searchQuery, setSearchQuery] = useState('');
  const { isCopied, triggerShare } = useShareCopy();
  const [bookmarkedSet, setBookmarkedSet] = useState<Set<string>>(new Set());
  const [bookmarkingKey, setBookmarkingKey] = useState<string | null>(null);

  const catMeta = CATEGORIES_META[category];
  const comboKey = useMemo(() => getComboKey(path), [path]);

  const sharedChatWords = useMemo(() => {
    if (!sharedChatKey || sharedChatKey === '__GLOBAL__') return [];
    return resolveDisplayWords(sharedChatKey.split('|||').filter(Boolean), fantasies);
  }, [sharedChatKey, fantasies]);

  const currentCards = useMemo(() => {
    return getCardsForPath(fantasies, path).map((card) => {
      const nextPath = [...path, card.text];
      return {
        ...card,
        cardComboKey: getComboKey(nextPath),
        nextCount: getCardsForPath(fantasies, nextPath).length,
        targetPath: nextPath,
      };
    });
  }, [fantasies, path]);

  const cardKeys = useMemo(() => currentCards.map((c) => c.cardComboKey), [currentCards]);

  const loadBookmarks = useCallback(async () => {
    const keysToCheck = path.length > 0 ? [comboKey, ...cardKeys] : cardKeys;
    if (keysToCheck.length === 0) {
      setBookmarkedSet(new Set());
      return;
    }
    const { data } = await supabase
      .from('branch_bookmarks')
      .select('combo_key')
      .eq('category', category)
      .eq('author', currentAuthor)
      .in('combo_key', keysToCheck);

    setBookmarkedSet(new Set((data || []).map((r: any) => String(r.combo_key))));
  }, [category, comboKey, cardKeys, currentAuthor, path.length]);

  useEffect(() => {
    loadBookmarks();
  }, [loadBookmarks]);

  const handleToggleBookmark = async (targetKey: string, e?: React.MouseEvent) => {
    e?.stopPropagation();
    if (targetKey === '__GLOBAL__' || bookmarkingKey === targetKey) return;
    setBookmarkingKey(targetKey);

    const nextBookmarked = !bookmarkedSet.has(targetKey);
    setBookmarkedSet((prev) => {
      const next = new Set(prev);
      if (nextBookmarked) next.add(targetKey);
      else next.delete(targetKey);
      return next;
    });

    const { error: bmError } = nextBookmarked
      ? await supabase
          .from('branch_bookmarks')
          .upsert([{ category, combo_key: targetKey, author: currentAuthor }])
      : await supabase
          .from('branch_bookmarks')
          .delete()
          .eq('category', category)
          .eq('combo_key', targetKey)
          .eq('author', currentAuthor);

    if (bmError) {
      alert('Ошибка закладки: ' + bmError.message);
      await loadBookmarks();
    }
    setBookmarkingKey(null);
  };

  const {
    msgCount,
    unreadCount,
    setUnreadCount,
    likesCount,
    isLiked,
    liking,
    toggleLike,
    cardLikesMap,
    likingCardKey,
    toggleCardLike,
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
        initialForward={initialForward}
        onRead={() => {
          setUnreadCount(0);
          onUnreadChanged?.();
        }}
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
        onNavigateForward={onNavigateForward}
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
            {path.map((step, idx) => (
              <span key={idx} className="crumb-subpill final-subpill">
                {step}
              </span>
            ))}
          </div>
        </div>
      ) : path.length === 0 ? (
        <div className="breadcrumbs">
          {catMeta.icon} {catMeta.title}
        </div>
      ) : (
        <div className="breadcrumbs breadcrumbs-pills">
          <div className="crumb-pills-list">
            {path.map((step, idx) => (
              <span key={idx} className="crumb-subpill">
                {step}
              </span>
            ))}
          </div>
        </div>
      )}

      {path.length === 0 ? (
        <div className="nav-actions">
          <button type="button" className="btn-ghost nav-btn" onClick={onGoHub}>
            ← В главное меню
          </button>
          <button
            type="button"
            className="btn-pink nav-btn"
            style={{ padding: '10px 12px', fontSize: 13 }}
            onClick={onCreateNew}
          >
            {catMeta.createLabel}
          </button>
        </div>
      ) : (
        <div className="nav-actions">
          <button className="btn-ghost nav-btn" onClick={() => updatePath(path.slice(0, -1))}>
            ← Назад
          </button>
          <button className="btn-ghost nav-btn" onClick={() => updatePath([])}>
            В меню категории
          </button>
        </div>
      )}

      <div className="branch-top-actions">
        {path.length > 0 && (
          <button type="button" className="btn-ghost grab-branch-btn" onClick={onContinueBranch}>
            Забрать
          </button>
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
          {unreadCount > 0 && <span className="unread-pill">+{unreadCount}</span>}
        </button>
        {path.length > 0 && (
          <>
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
              onClick={() => handleToggleBookmark(comboKey)}
              disabled={bookmarkingKey === comboKey}
              title={isCurrentBookmarked ? 'Убрать из закладок' : 'В закладки'}
            >
              {isCurrentBookmarked ? '★' : '☆'}
            </button>
            <button
              type="button"
              className={`btn-ghost like-branch-btn ${isLiked ? 'liked' : ''}`}
              onClick={toggleLike}
              disabled={liking}
            >
              {isLiked ? '❤️' : '🤍'} {likesCount}
            </button>
          </>
        )}
      </div>

      {!loading && !error && currentCards.length > 0 && (
        <div className="search-box">
          <input
            className="input search-input"
            type="text"
            placeholder={`Поиск в этой категории (${currentCards.length})...`}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
          {searchQuery && (
            <button type="button" className="search-clear-btn" onClick={() => setSearchQuery('')}>
              ×
            </button>
          )}
        </div>
      )}

      {loading ? (
        <p className="empty-text">Загружаем...</p>
      ) : error ? (
        <div style={{ textAlign: 'center' }}>
          <p className="error-text">Ошибка: {error}</p>
          <button className="btn-ghost" style={{ marginTop: 10 }} onClick={onRetry}>
            Повторить загрузку
          </button>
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
            return (
              <FeedCard
                key={norm(card.text)}
                category={category}
                card={card}
                likesCount={likeInfo.count}
                isLiked={likeInfo.liked}
                isLiking={likingCardKey === card.cardComboKey}
                isBookmarked={bookmarkedSet.has(card.cardComboKey)}
                isBookmarking={bookmarkingKey === card.cardComboKey}
                onSelect={(word) => updatePath([...path, word])}
                onToggleLike={toggleCardLike}
                onToggleBookmark={(e, targetKey) => handleToggleBookmark(targetKey, e)}
              />
            );
          })}
        </div>
      )}
    </div>
  );
}
