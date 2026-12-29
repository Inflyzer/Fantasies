import React, { useState, useMemo, useEffect } from 'react';
import { type CategoryId, type Fantasy } from './Types';
import { CATEGORIES_META } from './Catalog';
import { buildMenuShareUrl } from './Routes';
import { useShareCopy } from './Share';
import { norm, getComboKey, getCardsForPath } from './Tree';
import { resolveDisplayWords } from './Stats';
import { useFeedStats } from './Feedhook';
import { useBranchBookmarks } from './Markhook';
import Chat from './Chat';
import ReadyScreen from './Ready';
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

const ForkIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="6" cy="5" r="2.5" />
    <circle cx="18" cy="5" r="2.5" />
    <circle cx="12" cy="19" r="2.5" />
    <path d="M6 7.5v2a3.5 3.5 0 0 0 3.5 3.5h5A3.5 3.5 0 0 0 18 9.5v-2" />
    <line x1="12" y1="13" x2="12" y2="16.5" />
  </svg>
);

const PeopleIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="9" cy="7" r="3.5" />
    <path d="M2.5 19.5a6.5 6.5 0 0 1 13 0" />
    <circle cx="16.5" cy="8.5" r="2.8" />
    <path d="M16.5 13.5a5 5 0 0 1 5 5" />
  </svg>
);

export default function Feed({
  category, fantasies, currentAuthor, loading, error, path, sharedChatKey = null,
  onOpenChatKey, onUnreadChanged, onCloseSharedChat, onPathChange, onGoHub, onRetry, onCreateNew, onContinueBranch,
}: Props) {
  const [searchQuery, setSearchQuery] = useState('');
  const [readyOpen, setReadyOpen] = useState(false);
  const { isCopied, triggerShare } = useShareCopy();

  const catMeta = CATEGORIES_META[category];
  const comboKey = useMemo(() => getComboKey(path), [path]);

  useEffect(() => {
    setReadyOpen(false);
  }, [category, comboKey, sharedChatKey]);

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
    msgCount,
    unreadCount,
    setUnreadCount,
    readyCount,
    isReady,
    togglingReady,
    toggleReady,
  } = useFeedStats(category, comboKey, currentAuthor, path.length > 0, sharedChatKey !== null);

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
            <button
              type="button"
              className={`btn-ghost ready-branch-btn ${isReady ? 'is-ready' : ''}`}
              onClick={() => setReadyOpen(true)}
              title="Готовы к диалогу"
              aria-label="Готовы к диалогу"
            >
              <PeopleIcon />
              <span>{readyCount}</span>
            </button>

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
            onChange={(e) => setSearchQuery(e.target.value.replace(/?
/g, ' '))}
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
          {filteredCards.map((card) => (
            <FeedCard
              key={norm(card.text)}
              category={category}
              card={card}
              isBookmarked={bookmarkedSet.has(card.cardComboKey)}
              isBookmarking={bookmarkingKey === card.cardComboKey}
              onSelect={(word) => updatePath([...path, word])}
              onToggleBookmark={(e, targetKey) => toggleBookmark(targetKey, e)}
            />
          ))}
        </div>
      )}

      {readyOpen && path.length > 0 && (
        <ReadyScreen
          category={category}
          path={path}
          currentAuthor={currentAuthor}
          isJoined={isReady}
          toggling={togglingReady}
          onToggleJoin={toggleReady}
          onClose={() => setReadyOpen(false)}
        />
      )}
    </div>
  );
}
