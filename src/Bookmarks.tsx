import React, { useState, useEffect, useCallback } from 'react';
import { supabase } from './Db';
import { type Fantasy } from './Edit';
import { getCardsForPath, isPathPossible } from './Tree';
import { resolveDisplayWords, fetchCardsLikes } from './Stats';
import { buildMenuShareUrl, useShareCopy } from './Link';

export interface BookmarkItem {
  comboKey: string;
  words: string[];
  nextCount: number;
  likesCount: number;
  isLiked: boolean;
}

interface Props {
  currentAuthor: string;
  fantasies: Fantasy[];
  onOpenPath: (words: string[]) => void;
}

export default function Bookmarks({ currentAuthor, fantasies, onOpenPath }: Props) {
  const [items, setItems] = useState<BookmarkItem[]>([]);
  const [loading, setLoading] = useState(true);
  const { isCopied, triggerShare } = useShareCopy();
  const [likingKey, setLikingKey] = useState<string | null>(null);

  const loadBookmarks = useCallback(async () => {
    setLoading(true);
    const { data } = await supabase
      .from('branch_bookmarks')
      .select('combo_key, created_at')
      .eq('author', currentAuthor)
      .order('created_at', { ascending: false });

    const validEntries: { comboKey: string; words: string[]; nextCount: number }[] = [];
    const invalidKeys: string[] = [];

    for (const row of data || []) {
      const k = String(row.combo_key);
      if (!k || k === '__GLOBAL__') continue;
      const rawWords = k.split('|||').filter(Boolean);
      const words = resolveDisplayWords(rawWords, fantasies);

      if (isPathPossible(fantasies, words)) {
        validEntries.push({
          comboKey: k,
          words,
          nextCount: getCardsForPath(fantasies, words).length,
        });
      } else {
        invalidKeys.push(k);
      }
    }

    if (invalidKeys.length > 0) {
      await supabase
        .from('branch_bookmarks')
        .delete()
        .eq('author', currentAuthor)
        .in('combo_key', invalidKeys);
    }

    const likesMap = await fetchCardsLikes(
      validEntries.map((v) => v.comboKey),
      currentAuthor
    );

    setItems(
      validEntries.map((v) => {
        const likeInfo = likesMap.get(v.comboKey) || { count: 0, liked: false };
        return {
          ...v,
          likesCount: likeInfo.count,
          isLiked: likeInfo.liked,
        };
      })
    );
    setLoading(false);
  }, [currentAuthor, fantasies]);

  useEffect(() => {
    loadBookmarks();
  }, [loadBookmarks]);

  const handleRemove = async (e: React.MouseEvent, comboKey: string) => {
    e.stopPropagation();
    if (!confirm('Удалить эту ветку из закладок?')) return;
    const { error } = await supabase
      .from('branch_bookmarks')
      .delete()
      .eq('combo_key', comboKey)
      .eq('author', currentAuthor);

    if (error) alert('Ошибка: ' + error.message);
    else setItems((prev) => prev.filter((item) => item.comboKey !== comboKey));
  };

  const handleShare = (e: React.MouseEvent, item: BookmarkItem) => {
    e.stopPropagation();
    triggerShare(buildMenuShareUrl(item.words), item.words.join(' + '), item.comboKey);
  };

  const handleToggleLike = async (e: React.MouseEvent, item: BookmarkItem) => {
    e.stopPropagation();
    if (likingKey === item.comboKey) return;
    setLikingKey(item.comboKey);

    const nextLiked = !item.isLiked;
    setItems((prev) =>
      prev.map((r) =>
        r.comboKey === item.comboKey
          ? { ...r, isLiked: nextLiked, likesCount: Math.max(0, r.likesCount + (nextLiked ? 1 : -1)) }
          : r
      )
    );

    const { error } = nextLiked
      ? await supabase.from('branch_likes').upsert([{ combo_key: item.comboKey, author: currentAuthor }])
      : await supabase.from('branch_likes').delete().eq('combo_key', item.comboKey).eq('author', currentAuthor);

    if (error) {
      alert('Ошибка: ' + error.message);
      await loadBookmarks();
    }
    setLikingKey(null);
  };

  return (
    <div className="feed-container">
      <div className="breadcrumbs">Мои закладки</div>

      {loading ? (
        <p className="empty-text">Загружаем закладки...</p>
      ) : items.length === 0 ? (
        <p className="empty-text">У тебя пока нет сохранённых закладок.</p>
      ) : (
        items.map((item) => {
          const isFinal = item.nextCount === 0;
          return (
            <div
              key={item.comboKey}
              className={`fantasy-item chat-room-card ${isFinal ? 'final-bookmark' : ''}`}
              onClick={() => onOpenPath(item.words)}
            >
              <div className="chat-room-top">
                <div className="crumb-pills-list" style={{ justifyContent: 'flex-start' }}>
                  {item.words.map((w, i) => (
                    <span key={i} className={`crumb-subpill ${isFinal ? 'final-subpill' : ''}`}>{w}</span>
                  ))}
                </div>
              </div>

              <div className="chat-room-footer" style={{ justifyContent: isFinal ? 'center' : 'flex-end' }}>
                {item.nextCount > 0 && (
                  <div className="room-stat-pill">
                    <span>↳ {item.nextCount}</span>
                  </div>
                )}

                <button
                  type="button"
                  className="room-action-btn room-hide-btn"
                  onClick={(e) => handleRemove(e, item.comboKey)}
                  title="Удалить из закладок"
                >
                  ✕
                </button>

                <button
                  type="button"
                  className="room-action-btn room-share-btn"
                  onClick={(e) => handleShare(e, item)}
                  title="Поделиться веткой"
                >
                  {isCopied(item.comboKey) ? '✓' : '↗'}
                </button>

                <button
                  type="button"
                  className={`room-action-btn room-like-btn ${item.isLiked ? 'liked' : ''}`}
                  onClick={(e) => handleToggleLike(e, item)}
                  disabled={likingKey === item.comboKey}
                  title="Лайкнуть ветку"
                >
                  {item.isLiked ? '❤️' : '🤍'} {item.likesCount}
                </button>
              </div>
            </div>
          );
        })
      )}
    </div>
  );
}
