import React, { useState, useMemo, useEffect, useRef } from 'react';
import { type CategoryId, type Fantasy } from './Types';
import { CATEGORIES_META } from './Catalog';
import { buildMenuShareUrl } from './Routes';
import { useShareCopy } from './Share';
import { useOutsideDismiss } from './Dismiss';
import { useHistoryGuard } from './History';
import { norm, getComboKey, getCardsForPath, isCategoryRootKey } from './Tree';
import { resolveDisplayWords } from './Stats';
import { useFeedStats } from './Feedhook';
import { useBranchBookmarks } from './Markhook';
import { useBranchLikes } from './Likehook';
import { useCardSocialStats } from './Cardhook';
import Chat from './Chat';
import FeedCard, { type FeedCardItem } from './Card';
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

export default function Feed({
  category, fantasies, currentAuthor, loading, error, path, sharedChatKey = null,
  onOpenChatKey, onUnreadChanged, onCloseSharedChat, onPathChange, onGoHub, onRetry, onCreateNew, onContinueBranch,
}: Props) {
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [menuOpen, setMenuOpen] = useState(false);
  const [readyOpen, setReadyOpen] = useState(() => Boolean(window.history.state?.__readyDialogScreen));
  const [cardChatTarget, setCardChatTarget] = useState<{ comboKey: string; path: string[] } | null>(null);
  const [cardReadyTarget, setCardReadyTarget] = useState<{ comboKey: string; path: string[] } | null>(null);
  const [cardReadyToggling, setCardReadyToggling] = useState(false);

  const menuRef = useOutsideDismiss(menuOpen, () => setMenuOpen(false));
  const searchInputRef = useRef<HTMLTextAreaElement>(null);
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

  useEffect(() => {
    if (searchOpen) {
      searchInputRef.current?.focus();
    }
  }, [searchOpen]);

  useHistoryGuard(searchOpen && sharedChatKey === null && !cardChatTarget && !cardReadyTarget, '__feedSearch', () => {
    setSearchOpen(false);
    setSearchQuery('');
    return true;
  });

  useHistoryGuard(Boolean(cardChatTarget), '__cardChatOverlay', () => {
    const key = cardChatTarget?.comboKey;
    setCardChatTarget(null);
    if (key) {
      clearCardUnread(key);
      refreshSingleCardStat(key);
    }
    onUnreadChanged?.();
    return true;
  });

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

  const isOverlayPaused = sharedChatKey !== null || Boolean(cardChatTarget) || Boolean(cardReadyTarget);

  const { likesMap, togglingKey: likingKey, toggleLike } = useBranchLikes(
    category,
    allLikeKeys,
    currentAuthor,
    isOverlayPaused
  );

  const { bookmarksMap, bookmarkingKey, toggleBookmark } = useBranchBookmarks(
    category,
    comboKey,
    cardKeys,
    currentAuthor,
    path.length > 0,
    isOverlayPaused
  );

  const {
    statsMap: cardStatsMap,
    recordShare: recordCardShare,
    toggleReadyForKey: toggleCardReadyForKey,
    clearCardUnread,
    refreshSingleCardStat,
  } = useCardSocialStats(category, cardKeys, currentAuthor, isOverlayPaused);

  const {
    subCount, isSubscribed, unreadCount, setUnreadCount, readyCount, isReady, readyToggling, toggleReady,
  } = useFeedStats(category, comboKey, currentAuthor, path.length > 0, isOverlayPaused);

  const filteredCards = useMemo(() => {
    const q = norm(searchQuery);
    return q ? currentCards.filter((c) => norm(c.text).includes(q)) : currentCards;
  }, [currentCards, searchQuery]);

  const updatePath = (nextPath: string[]) => {
    setMenuOpen(false);
    setReadyOpen(false);
    setCardChatTarget(null);
    setCardReadyTarget(null);
    setSearchOpen(false);
    setSearchQuery('');
    onPathChange(nextPath);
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
          setSearchOpen(false);
          setSearchQuery('');
          onGoHub();
        }}
      />
    );
  }

  const isRoot = path.length === 0;
  const isBranchFinished = !loading && !error && !isRoot && currentCards.length === 0;
  const currentBookmark = bookmarksMap[comboKey] || { count: 0, bookmarked: false };
  const currentLike = likesMap[comboKey] || { count: 0, liked: false };
  const showUnreadDot = isSubscribed && unreadCount > 0;
  const shareTitle = isRoot ? catMeta.title : path.join(' + ');
  const canSearch = !loading && !error && currentCards.length > 0;
  const searchCounter = searchQuery.trim() ? `${filteredCards.length}/${currentCards.length}` : '';

  const handleCloseSearch = () => {
    if (window.history.state?.__feedSearch) {
      window.history.back();
      return;
    }
    setSearchOpen(false);
    setSearchQuery('');
  };

  const runMenuAction = (fn: () => void) => {
    setMenuOpen(false);
    fn();
  };

  const handleOpenCardChat = (e: React.MouseEvent, card: FeedCardItem) => {
    e.stopPropagation();
    setMenuOpen(false);
    clearCardUnread(card.cardComboKey);
    setCardChatTarget({ comboKey: card.cardComboKey, path: card.targetPath });
  };

  const handleCloseCardChat = () => {
    const key = cardChatTarget?.comboKey;
    if (window.history.state?.__cardChatOverlay) {
      window.history.back();
      return;
    }
    setCardChatTarget(null);
    if (key) {
      clearCardUnread(key);
      refreshSingleCardStat(key);
    }
    onUnreadChanged?.();
  };

  const handleOpenCardReady = (e: React.MouseEvent, card: FeedCardItem) => {
    e.stopPropagation();
    setMenuOpen(false);
    setCardReadyTarget({ comboKey: card.cardComboKey, path: card.targetPath });
  };

  const cardReadyStat = cardReadyTarget ? cardStatsMap[cardReadyTarget.comboKey] : undefined;

  return (
    <div className="feed-container feed-full-bleed">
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

      {searchOpen ? (
        <div className="feed-top-bar">
          <button
            type="button"
            className="feed-bar-btn is-sq"
            onClick={handleCloseSearch}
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
              placeholder={`Поиск (${currentCards.length})...`}
              value={searchQuery}
              onKeyDown={(e) => {
                if (e.key === 'Enter') e.preventDefault();
              }}
              onChange={(e) => {
                const clean = e.target.value.split(String.fromCharCode(13)).join(' ').split(String.fromCharCode(10)).join(' ');
                setSearchQuery(clean);
              }}
            />
            {searchCounter && <span className="chat-search-counter">{searchCounter}</span>}
          </div>
        </div>
      ) : (
        <div className="feed-top-bar">
          <button
            type="button"
            className="feed-bar-btn is-sq"
            onClick={() => (isRoot ? onGoHub() : updatePath(path.slice(0, -1)))}
            aria-label="Назад"
          >
            <BackIcon />
          </button>

          <button
            type="button"
            className={`feed-bar-btn ${isSubscribed ? 'is-subscribed' : ''}`}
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
            className={`feed-bar-btn ${isReady ? 'is-ready' : ''}`}
            onClick={() => setReadyOpen(true)}
            title="Готовы к диалогу"
            aria-label="Готовы к диалогу"
          >
            <PeopleIcon />
            <span>{readyCount}</span>
          </button>

          <button
            type="button"
            className={`feed-bar-btn ${currentBookmark.bookmarked ? 'is-bookmarked' : ''}`}
            onClick={() => toggleBookmark(comboKey)}
            disabled={bookmarkingKey === comboKey}
            title={currentBookmark.bookmarked ? 'Убрать из закладок' : 'В закладки'}
            aria-label={currentBookmark.bookmarked ? 'Убрать из закладок' : 'В закладки'}
          >
            <StarIcon filled={currentBookmark.bookmarked} />
            <span>{currentBookmark.count}</span>
          </button>

          <button
            type="button"
            className={`feed-bar-btn ${currentLike.liked ? 'is-liked' : ''}`}
            onClick={() => toggleLike(comboKey)}
            disabled={likingKey === comboKey}
            title={currentLike.liked ? 'Убрать лайк' : 'Нравится'}
            aria-label={currentLike.liked ? 'Убрать лайк' : 'Нравится'}
          >
            <HeartIcon filled={currentLike.liked} />
            <span>{currentLike.count}</span>
          </button>

          <div ref={menuRef} className="chat-menu-anchor">
            <button
              type="button"
              className="feed-bar-btn is-sq"
              onClick={() => setMenuOpen((v) => !v)}
              aria-label="Меню"
            >
              <ListIcon />
            </button>

            {menuOpen && (
              <div className="chat-dropdown-menu">
                <button
                  type="button"
                  className="chat-dropdown-item"
                  onClick={() => runMenuAction(isRoot ? onCreateNew : onContinueBranch)}
                >
                  {isRoot ? <PlusIcon /> : <ForkIcon />}
                  <span>{isRoot ? CREATE_MENU_LABEL[category] : 'Ответвиться'}</span>
                </button>

                <button
                  type="button"
                  className="chat-dropdown-item"
                  onClick={() =>
                    runMenuAction(() => triggerShare(buildMenuShareUrl(category, path), shareTitle))
                  }
                >
                  {isCopied() ? <CheckIcon /> : <ShareIcon />}
                  <span>{isCopied() ? 'Ссылка скопирована' : 'Поделиться'}</span>
                </button>

                <button
                  type="button"
                  className="chat-dropdown-item"
                  disabled={!canSearch}
                  onClick={() =>
                    runMenuAction(() => {
                      setSearchQuery('');
                      setSearchOpen(true);
                    })
                  }
                >
                  <SearchIcon />
                  <span>Поиск</span>
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {loading ? (
        <p className="empty-text">Загружаем...</p>
      ) : error ? (
        <div style={{ textAlign: 'center', margin: 'auto', padding: 20 }}>
          <p className="error-text">Ошибка: {error}</p>
          <button className="btn-ghost" style={{ marginTop: 10 }} onClick={onRetry}>Повторить загрузку</button>
        </div>
      ) : currentCards.length === 0 ? (
        isRoot ? (
          <p className="empty-text">В этой категории пока пусто. Открой меню сверху, чтобы создать!</p>
        ) : (
          <div className="void-empty-state">Больше пока нет</div>
        )
      ) : filteredCards.length === 0 ? (
        <p className="empty-text">По запросу «{searchQuery}» ничего не найдено</p>
      ) : (
        <div className="cards-list">
          {filteredCards.map((card) => {
            const cardLike = likesMap[card.cardComboKey] || { count: 0, liked: false };
            const cardBookmark = bookmarksMap[card.cardComboKey] || { count: 0, bookmarked: false };
            const cardSocial = cardStatsMap[card.cardComboKey] || {
              subCount: 0,
              isSubscribed: false,
              unreadCount: 0,
              readyCount: 0,
              isReady: false,
              shareCount: 0,
              isShared: false,
            };
            return (
              <FeedCard
                key={norm(card.text)}
                category={category}
                card={card}
                subCount={cardSocial.subCount}
                isSubscribed={cardSocial.isSubscribed}
                hasUnread={cardSocial.isSubscribed && cardSocial.unreadCount > 0}
                readyCount={cardSocial.readyCount}
                isReady={cardSocial.isReady}
                likeCount={cardLike.count}
                isLiked={cardLike.liked}
                isLiking={likingKey === card.cardComboKey}
                bookmarkCount={cardBookmark.count}
                isBookmarked={cardBookmark.bookmarked}
                isBookmarking={bookmarkingKey === card.cardComboKey}
                shareCount={cardSocial.shareCount}
                onSelect={(word) => updatePath([...path, word])}
                onOpenChat={handleOpenCardChat}
                onOpenReady={handleOpenCardReady}
                onToggleLike={(e, targetKey) => toggleLike(targetKey, e)}
                onToggleBookmark={(e, targetKey) => toggleBookmark(targetKey, e)}
                onRecordShare={recordCardShare}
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

      {cardChatTarget && (
        <Chat
          category={category}
          path={cardChatTarget.path}
          currentAuthor={currentAuthor}
          onRead={() => {
            clearCardUnread(cardChatTarget.comboKey);
            onUnreadChanged?.();
          }}
          onClose={handleCloseCardChat}
          onGoHome={() => {
            setCardChatTarget(null);
            setSearchOpen(false);
            setSearchQuery('');
            onGoHub();
          }}
        />
      )}

      {cardReadyTarget && (
        <ReadyScreen
          category={category}
          path={cardReadyTarget.path}
          comboKey={cardReadyTarget.comboKey}
          currentAuthor={currentAuthor}
          isReady={Boolean(cardReadyStat?.isReady)}
          readyToggling={cardReadyToggling}
          onToggleReady={async () => {
            setCardReadyToggling(true);
            const ok = await toggleCardReadyForKey(cardReadyTarget.comboKey);
            setCardReadyToggling(false);
            return ok;
          }}
          onClose={() => {
            const key = cardReadyTarget.comboKey;
            setCardReadyTarget(null);
            refreshSingleCardStat(key);
          }}
        />
      )}
    </div>
  );
}
