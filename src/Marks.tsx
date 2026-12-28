import React, { useState, useEffect, useCallback } from 'react';
import { type CategoryId, type Fantasy } from './Types';
import { supabase } from './Client';
import { CATEGORIES_META, CATEGORY_LIST, isValidCategory } from './Catalog';
import { getCardsForPath, isPathPossible } from './Tree';
import { resolveDisplayWords, fetchCardsLikes, fetchCardsViews } from './Stats';
import Markcard from './Markcard';

export interface BookmarkItem {
  category: CategoryId;
  comboKey: string;
  words: string[];
  nextCount: number;
  viewsCount: number;
  likesCount: number;
  isLiked: boolean;
}

interface Props {
  currentAuthor: string;
  fantasies: Fantasy[];
  onOpenPath: (category: CategoryId, words: string[]) => void;
}

export default function Bookmarks({ currentAuthor, fantasies, onOpenPath }: Props) {
  const [items, setItems] = useState<BookmarkItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterCat, setFilterCat] = useState<'all' | CategoryId>('all');
  const [likingKey, setLikingKey] = useState<string | null>(null);

  const loadBookmarks = useCallback(async () => {
    setLoading(true);
    const { data } = await supabase
      .from('branch_bookmarks')
      .select('category, combo_key, created_at')
      .eq('author', currentAuthor)
      .order('created_at', { ascending: false });

    const validEntries: { category: CategoryId; comboKey: string; words: string[]; nextCount: number }[] = [];
    const invalidRows: { category: CategoryId; combo_key: string }[] = [];

    for (const row of data || []) {
      const k = String(row.combo_key);
      const cat: CategoryId = isValidCategory(row.category) ? row.category : 'fantasies';
      if (!k || k === '__GLOBAL__') continue;

      const catFantasies = fantasies.filter((f) => f.category === cat);
      const rawWords = k.split('|||').filter(Boolean);
      const words = resolveDisplayWords(rawWords, catFantasies);

      if (isPathPossible(catFantasies, words)) {
        validEntries.push({
          category: cat,
          comboKey: k,
          words,
          nextCount: getCardsForPath(catFantasies, words).length,
        });
      } else {
        invalidRows.push({ category: cat, combo_key: k });
      }
    }

    if (invalidRows.length > 0) {
      await Promise.all(
        invalidRows.map((inv) =>
          supabase
            .from('branch_bookmarks')
            .delete()
            .eq('author', currentAuthor)
            .eq('category', inv.category)
            .eq('combo_key', inv.combo_key)
        )
      );
    }

    const likesByCat = new Map<CategoryId, Map<string, { count: number; liked: boolean }>>();
    const viewsByCat = new Map<CategoryId, Map<string, number>>();
    await Promise.all(
      CATEGORY_LIST.map(async (catMeta) => {
        const catId = catMeta.id;
        const catKeys = validEntries.filter((v) => v.category === catId).map((v) => v.comboKey);
        if (catKeys.length > 0) {
          const [likesMap, viewsMap] = await Promise.all([
            fetchCardsLikes(catId, catKeys, currentAuthor),
            fetchCardsViews(catId, catKeys, currentAuthor),
          ]);
          likesByCat.set(catId, likesMap);
          viewsByCat.set(catId, viewsMap);
        }
      })
    );

    setItems(
      validEntries.map((v) => {
        const likeInfo = likesByCat.get(v.category)?.get(v.comboKey) || { count: 0, liked: false };
        const viewsCount = viewsByCat.get(v.category)?.get(v.comboKey) ?? 0;
        return {
          ...v,
          viewsCount,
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

  const handleRemove = async (e: React.MouseEvent, item: BookmarkItem) => {
    e.stopPropagation();
    if (!confirm('Удалить эту ветку из закладок?')) return;
    const { error } = await supabase
      .from('branch_bookmarks')
      .delete()
      .eq('category', item.category)
      .eq('combo_key', item.comboKey)
      .eq('author', currentAuthor);

    if (error) alert('Ошибка: ' + error.message);
    else {
      setItems((prev) =>
        prev.filter((x) => !(x.category === item.category && x.comboKey === item.comboKey))
      );
    }
  };

  const handleToggleLike = async (e: React.MouseEvent, item: BookmarkItem) => {
    e.stopPropagation();
    const uid = `${item.category}_${item.comboKey}`;
    if (likingKey === uid) return;
    setLikingKey(uid);

    const nextLiked = !item.isLiked;
    setItems((prev) =>
      prev.map((r) =>
        r.category === item.category && r.comboKey === item.comboKey
          ? { ...r, isLiked: nextLiked, likesCount: Math.max(0, r.likesCount + (nextLiked ? 1 : -1)) }
          : r
      )
    );

    const { error } = nextLiked
      ? await supabase
          .from('branch_likes')
          .upsert([{ category: item.category, combo_key: item.comboKey, author: currentAuthor }])
      : await supabase
          .from('branch_likes')
          .delete()
          .eq('category', item.category)
          .eq('combo_key', item.comboKey)
          .eq('author', currentAuthor);

    if (error) {
      alert('Ошибка: ' + error.message);
      await loadBookmarks();
    }
    setLikingKey(null);
  };

  const filteredItems =
    filterCat === 'all' ? items : items.filter((it) => it.category === filterCat);

  return (
    <div className="feed-container">
      <div className="breadcrumbs">Мои закладки</div>

      {!loading && items.length > 0 && (
        <div className="cat-filter-bar">
          <button
            type="button"
            className={`cat-filter-btn ${filterCat === 'all' ? 'active' : ''}`}
            onClick={() => setFilterCat('all')}
          >
            Все ({items.length})
          </button>
          {CATEGORY_LIST.map((cat) => {
            const count = items.filter((it) => it.category === cat.id).length;
            return (
              <button
                key={cat.id}
                type="button"
                className={`cat-filter-btn ${cat.themeClass} ${filterCat === cat.id ? 'active' : ''}`}
                onClick={() => setFilterCat(cat.id)}
                title={cat.title}
              >
                <span>{cat.icon}</span>
                {count > 0 && <span className="cat-filter-count">{count}</span>}
              </button>
            );
          })}
        </div>
      )}

      {loading ? (
        <p className="empty-text">Загружаем закладки...</p>
      ) : filteredItems.length === 0 ? (
        <p className="empty-text">
          {filterCat === 'all'
            ? 'У тебя пока нет сохранённых закладок.'
            : `В категории «${CATEGORIES_META[filterCat].title}» закладок нет.`}
        </p>
      ) : (
        filteredItems.map((item) => {
          const uid = `${item.category}_${item.comboKey}`;
          return (
            <Markcard
              key={uid}
              item={item}
              isLiking={likingKey === uid}
              onOpen={(target) => onOpenPath(target.category, target.words)}
              onRemove={handleRemove}
              onToggleLike={handleToggleLike}
            />
          );
        })
      )}
    </div>
  );
}
