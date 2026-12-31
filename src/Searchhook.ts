import { useState, useMemo, useCallback } from 'react';
import { type ChatMessage } from './Types';
import { useHistoryGuard } from './History';

export function useChatSearch(messages: ChatMessage[], guardKey: string) {
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchMode, setSearchMode] = useState<'chat' | 'list'>('chat');
  const [searchQuery, setSearchQuery] = useState('');
  const [matchCursor, setMatchCursor] = useState(0);

  const resetSearch = useCallback(() => {
    setSearchOpen(false);
    setSearchMode('chat');
    setSearchQuery('');
    setMatchCursor(0);
  }, []);

  useHistoryGuard(searchOpen, guardKey, () => {
    resetSearch();
    return true;
  });

  const matchedIds = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!searchOpen || !q) return [];
    return messages
      .filter((m) => (m.text || '').toLowerCase().includes(q))
      .map((m) => m.id);
  }, [messages, searchOpen, searchQuery]);

  const activeMatchIndex =
    matchedIds.length > 0 ? Math.min(matchCursor, matchedIds.length - 1) : 0;
  const activeMatchId = matchedIds[activeMatchIndex] || null;

  const openSearch = () => {
    setSearchOpen(true);
    setSearchMode('chat');
    setSearchQuery('');
    setMatchCursor(0);
  };

  const closeSearch = () => {
    if (window.history.state?.[guardKey]) {
      window.history.back();
      return;
    }
    resetSearch();
  };

  const toggleSearchMode = () => {
    setSearchMode((m) => (m === 'chat' ? 'list' : 'chat'));
  };

  const selectFromList = (msgId: string) => {
    const idx = matchedIds.indexOf(msgId);
    if (idx !== -1) setMatchCursor(idx);
    setSearchMode('chat');
  };

  const updateQuery = (val: string) => {
    setSearchQuery(val);
    const q = val.trim().toLowerCase();
    if (!q) {
      setMatchCursor(0);
      return;
    }
    const count = messages.filter((m) => (m.text || '').toLowerCase().includes(q)).length;
    setMatchCursor(count > 0 ? count - 1 : 0);
  };

  const prevMatch = () => {
    if (matchedIds.length === 0) return;
    setMatchCursor((prev) => (prev <= 0 ? matchedIds.length - 1 : prev - 1));
  };

  const nextMatch = () => {
    if (matchedIds.length === 0) return;
    setMatchCursor((prev) => (prev >= matchedIds.length - 1 ? 0 : prev + 1));
  };

  return {
    searchOpen,
    searchMode,
    searchQuery,
    matchedIds,
    activeMatchIndex,
    activeMatchId,
    openSearch,
    closeSearch,
    toggleSearchMode,
    selectFromList,
    updateQuery,
    prevMatch,
    nextMatch,
  };
}
