import React, { useState, useMemo, useEffect } from 'react';
import { type CategoryId, type Fantasy } from './Types';
import { CATEGORIES_META } from './Catalog';
import { useHistoryGuard } from './History';
import { norm, getComboKey, isCategoryRootKey } from './Tree';
import { resolveDisplayWords } from './Stats';
import { useFeedStats } from './Feedhook';
import { useSortedCards } from './Feedsort';
import Chat from './Chat';
import FeedCard from './Card';
import Feedbar from './Feedbar';
import Feedmodals from './Feedmodals';
import Sortmodal, { type FeedSortConfig, loadFeedSort, saveFeedSort } from './Sortmodal';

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
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [menuOpen, setMenuOpen] = useState(false);
  const [sortModalOpen, setSortModalOpen] = useState(false);
  const [sortConfig, setSortConfig] = useState<FeedSortConfig>(() => loadFeedSort(currentAuthor));
  const [readyOpen, setReadyOpen] = useState(() => Boolean(window.history.state?.__readyDialogScreen));
  const [cardChatTarget, setCardChatTarget] = useState<{ comboKey: string; path: string[] } | null>(null);
  const [cardReadyTarget, setCardReadyTarget] = useState<{ comboKey: string; path: string[] } | null>(null);
  const [cardReadyToggling, setCardReadyToggling] = useState(false);

  useEffect(() => { setSortConfig(loadFeedSort(currentAuthor)); }, [currentAuthor]);

  useEffect(() => {
    const sync = () => { if (window.history.state?.__readyDialogScreen) setReadyOpen(true); };
    window.addEventListener('popstate', sync);
    return () => window.removeEventListener('popstate', sync);
  }, []);

  useHistoryGuard(searchOpen && sharedChatKey === null && !cardChatTarget && !cardReadyTarget, '__feedSearch', () => {
    setSearchOpen(false);
    setSearchQuery('');
    return true;
  });

  useHistoryGuard(Boolean(cardChatTarget), '__cardChatOverlay', () => {
    const key = cardChatTarget?.comboKey;
    setCardChatTarget(null);
    if (key) { social.clearCardUnread(key); social.refreshSingleCardStat(key); }
    onUnreadChanged?.();
    return true;
  });

  const catMeta = CATEGORIES_META[category];
  const comboKey = useMemo(() => getComboKey(path, category), [path, category]);
  const sharedChatWords = useMemo(() => {
    if (!sharedChatKey || isCategoryRootKey(sharedChatKey)) return [];
    return resolveDisplayWords(sharedChatKey.split('|||').filter(Boolean), fantasies);
  }, [sharedChatKey, fantasies]);

  const paused = sharedChatKey !== null || Boolean(cardChatTarget) || Boolean(cardReadyTarget) || sortModalOpen;
  const { currentCards, sortedCards, likes, bookmarks, social } = useSortedCards({
    category, fantasies: sharedChatKey !== null ? [] : fantasies, path, comboKey, currentAuthor, searchQuery, sortConfig, paused,
  });
  const { subCount, isSubscribed, unreadCount, setUnreadCount, readyCount, isReady, readyToggling, toggleReady } =
    useFeedStats(category, comboKey, currentAuthor, path.length > 0, paused);

  const updatePath = (nextPath: string[]) => {
    setMenuOpen(false); setSortModalOpen(false); setReadyOpen(false);
    setCardChatTarget(null); setCardReadyTarget(null); setSearchOpen(false); setSearchQuery('');
    onPathChange(nextPath);
  };

  if (sharedChatKey !== null) {
    return (
      <Chat
        category={category} path={sharedChatWords} currentAuthor={currentAuthor}
        onRead={() => { setUnreadCount(0); onUnreadChanged?.(); }}
        onClose={() => { setUnreadCount(0); onPathChange(sharedChatWords); onCloseSharedChat?.(); }}
        onGoHome={() => { setUnreadCount(0); setSearchOpen(false); setSearchQuery(''); onGoHub(); }}
      />
    );
  }

  const isRoot = path.length === 0;
  const isFinished = !loading && !error && !isRoot && currentCards.length === 0;
  const curBookmark = bookmarks.bookmarksMap[comboKey] || { count: 0, bookmarked: false };
  const curLike = likes.likesMap[comboKey] || { count: 0, liked: false };

  return (
    <div className="feed-container feed-full-bleed">
      {isFinished ? (
        <div className="final-chain-card">
          <div className="crumb-pills-list">{path.map((s, i) => <span key={i} className="crumb-subpill final-subpill">{s}</span>)}</div>
        </div>
      ) : isRoot ? (
        <div className="breadcrumbs">{catMeta.icon} {catMeta.title}</div>
      ) : (
        <div className="breadcrumbs breadcrumbs-pills">
          <div className="crumb-pills-list">{path.map((s, i) => <span key={i} className="crumb-subpill">{s}</span>)}</div>
        </div>
      )}

      <Feedbar
        category={category} path={path} isRoot={isRoot}
        shareTitle={isRoot ? catMeta.title : path.join(' + ')}
        searchOpen={searchOpen} searchQuery={searchQuery} totalCount={currentCards.length}
        searchCounter={searchQuery.trim() ? `${sortedCards.length}/${currentCards.length}` : ''}
        canSearch={!loading && !error && currentCards.length > 0}
        menuOpen={menuOpen} subCount={subCount} isSubscribed={isSubscribed}
        showUnreadDot={isSubscribed && unreadCount > 0} readyCount={readyCount} isReady={isReady}
        bookmarkCount={curBookmark.count} isBookmarked={curBookmark.bookmarked} bookmarkDisabled={bookmarks.bookmarkingKey === comboKey}
        likeCount={curLike.count} isLiked={curLike.liked} likeDisabled={likes.togglingKey === comboKey}
        onBack={() => (isRoot ? onGoHub() : updatePath(path.slice(0, -1)))}
        onOpenChat={() => { setUnreadCount(0); onOpenChatKey?.(comboKey); }}
        onOpenReady={() => setReadyOpen(true)}
        onToggleBookmark={() => bookmarks.toggleBookmark(comboKey)}
        onToggleLike={() => likes.toggleLike(comboKey)}
        onToggleMenu={() => setMenuOpen((v) => !v)}
        onCloseMenu={() => setMenuOpen(false)}
        onCreateOrBranch={isRoot ? onCreateNew : onContinueBranch}
        onOpenSearch={() => { setSearchQuery(''); setSearchOpen(true); }}
        onCloseSearch={() => { if (window.history.state?.__feedSearch) window.history.back(); else { setSearchOpen(false); setSearchQuery(''); } }}
        onSearchQueryChange={setSearchQuery}
        onOpenSort={() => setSortModalOpen(true)}
      />

      {loading ? (
        <p className="empty-text">Загружаем...</p>
      ) : error ? (
        <div style={{ textAlign: 'center', margin: 'auto', padding: 20 }}>
          <p className="error-text">Ошибка: {error}</p>
          <button className="btn-ghost" style={{ marginTop: 10 }} onClick={onRetry}>Повторить загрузку</button>
        </div>
      ) : currentCards.length === 0 ? (
        isRoot ? <p className="empty-text">В этой категории пока пусто. Открой меню сверху, чтобы создать!</p> : <div className="void-empty-state">Больше пока нет</div>
      ) : sortedCards.length === 0 ? (
        <p className="empty-text">По запросу «{searchQuery}» ничего не найдено</p>
      ) : (
        <div className="cards-list">
          {sortedCards.map((card) => {
            const cLike = likes.likesMap[card.cardComboKey] || { count: 0, liked: false };
            const cMark = bookmarks.bookmarksMap[card.cardComboKey] || { count: 0, bookmarked: false };
            const cSoc = social.statsMap[card.cardComboKey] || { subCount: 0, isSubscribed: false, unreadCount: 0, readyCount: 0, isReady: false, shareCount: 0, isShared: false };
            return (
              <FeedCard
                key={norm(card.text)} category={category} card={card}
                subCount={cSoc.subCount} isSubscribed={cSoc.isSubscribed} hasUnread={cSoc.isSubscribed && cSoc.unreadCount > 0}
                readyCount={cSoc.readyCount} isReady={cSoc.isReady}
                likeCount={cLike.count} isLiked={cLike.liked} isLiking={likes.togglingKey === card.cardComboKey}
                bookmarkCount={cMark.count} isBookmarked={cMark.bookmarked} isBookmarking={bookmarks.bookmarkingKey === card.cardComboKey}
                shareCount={cSoc.shareCount}
                onSelect={(w) => updatePath([...path, w])}
                onOpenChat={(e, c) => { e.stopPropagation(); setMenuOpen(false); social.clearCardUnread(c.cardComboKey); setCardChatTarget({ comboKey: c.cardComboKey, path: c.targetPath }); }}
                onOpenReady={(e, c) => { e.stopPropagation(); setMenuOpen(false); setCardReadyTarget({ comboKey: c.cardComboKey, path: c.targetPath }); }}
                onToggleLike={(e, k) => likes.toggleLike(k, e)}
                onToggleBookmark={(e, k) => bookmarks.toggleBookmark(k, e)}
                onRecordShare={social.recordShare}
              />
            );
          })}
        </div>
      )}

      <Sortmodal open={sortModalOpen} value={sortConfig} onSelect={(next) => { setSortConfig(next); saveFeedSort(currentAuthor, next); }} onClose={() => setSortModalOpen(false)} />

      <Feedmodals
        category={category} path={path} comboKey={comboKey} currentAuthor={currentAuthor}
        isReady={isReady} readyToggling={readyToggling} readyOpen={readyOpen}
        cardChatTarget={cardChatTarget} cardReadyTarget={cardReadyTarget}
        cardReadyStat={cardReadyTarget ? social.statsMap[cardReadyTarget.comboKey] : undefined}
        cardReadyToggling={cardReadyToggling}
        onToggleReady={toggleReady} onCloseReady={() => setReadyOpen(false)}
        onCloseCardChat={() => {
          const key = cardChatTarget?.comboKey;
          if (window.history.state?.__cardChatOverlay) { window.history.back(); return; }
          setCardChatTarget(null);
          if (key) { social.clearCardUnread(key); social.refreshSingleCardStat(key); }
          onUnreadChanged?.();
        }}
        onClearCardUnread={social.clearCardUnread} onUnreadChanged={onUnreadChanged}
        onGoHubClean={() => { setCardChatTarget(null); setSearchOpen(false); setSearchQuery(''); onGoHub(); }}
        onToggleCardReady={async () => {
          if (!cardReadyTarget) return false;
          setCardReadyToggling(true);
          const ok = await social.toggleReadyForKey(cardReadyTarget.comboKey);
          setCardReadyToggling(false);
          return ok;
        }}
        onCloseCardReady={() => {
          const key = cardReadyTarget?.comboKey;
          setCardReadyTarget(null);
          if (key) social.refreshSingleCardStat(key);
        }}
      />
    </div>
  );
}
