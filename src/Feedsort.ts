import { useMemo } from 'react';
import { type CategoryId, type Fantasy } from './Types';
import { norm, getComboKey, getCardsForPath } from './Tree';
import { useBranchBookmarks } from './Markhook';
import { useBranchLikes } from './Likehook';
import { useCardSocialStats } from './Cardhook';
import { type FeedSortConfig } from './Sortmodal';
import { type FeedCardItem } from './Card';

export function useSortedCards(params: {
  category: CategoryId;
  fantasies: Fantasy[];
  path: string[];
  comboKey: string;
  currentAuthor: string;
  searchQuery: string;
  sortConfig: FeedSortConfig;
  paused: boolean;
}) {
  const { category, fantasies, path, comboKey, currentAuthor, searchQuery, sortConfig, paused } = params;

  const currentCards = useMemo<FeedCardItem[]>(() => {
    return getCardsForPath(fantasies, path).map((card) => {
      const nextPath = [...path, card.text];
      return {
        ...card,
        cardComboKey: getComboKey(nextPath, category),
        nextCount: getCardsForPath(fantasies, nextPath).length,
        targetPath: nextPath,
      };
    });
  }, [fantasies, path, category]);

  const cardKeys = useMemo(() => currentCards.map((c) => c.cardComboKey), [currentCards]);
  const allLikeKeys = useMemo(() => (comboKey ? [comboKey, ...cardKeys] : cardKeys), [comboKey, cardKeys]);

  const likes = useBranchLikes(category, allLikeKeys, currentAuthor, paused);
  const bookmarks = useBranchBookmarks(category, comboKey, cardKeys, currentAuthor, path.length > 0, paused);
  const social = useCardSocialStats(category, cardKeys, currentAuthor, paused);

  const sortedCards = useMemo(() => {
    const q = norm(searchQuery);
    const list = q ? currentCards.filter((c) => norm(c.text).includes(q)) : [...currentCards];

    const valOf = (c: FeedCardItem) => {
      if (sortConfig.field === 'next') return c.nextCount;
      if (sortConfig.field === 'chat') return social.statsMap[c.cardComboKey]?.subCount ?? 0;
      if (sortConfig.field === 'ready') return social.statsMap[c.cardComboKey]?.readyCount ?? 0;
      if (sortConfig.field === 'bookmark') return bookmarks.bookmarksMap[c.cardComboKey]?.count ?? 0;
      if (sortConfig.field === 'like') return likes.likesMap[c.cardComboKey]?.count ?? 0;
      return social.statsMap[c.cardComboKey]?.shareCount ?? 0;
    };

    list.sort((a, b) => {
      const d = valOf(b) - valOf(a);
      if (d !== 0) return sortConfig.dir === 'desc' ? d : -d;
      return a.text.localeCompare(b.text, 'ru', { sensitivity: 'base' });
    });

    return list;
  }, [currentCards, searchQuery, sortConfig, social.statsMap, bookmarks.bookmarksMap, likes.likesMap]);

  return {
    currentCards,
    sortedCards,
    likes,
    bookmarks,
    social,
  };
}
