import React, { useState, useEffect, useCallback } from 'react';
import { type CategoryId, type Fantasy } from './Types';
import { supabase } from './Client';
import { CATEGORIES_META, CATEGORY_LIST, isValidCategory } from './Catalog';
import { isCategoryRootKey, isPathPossible } from './Tree';
import { resolveDisplayWords } from './Stats';
import ReadyScreen from './Ready';

interface ReadyBranchItem {
  category: CategoryId;
  comboKey: string;
  words: string[];
  displayWords: string[];
}

interface Props {
  currentAuthor: string;
  fantasies: Fantasy[];
  activeCategory: CategoryId;
  activeReadyKey: string | null;
  onSelectReady: (category: CategoryId, comboKey: string | null) => void;
  onGoHome: () => void;
}

export default function ReadyBranchesList({
  currentAuthor,
  fantasies,
  activeCategory,
  activeReadyKey,
  onSelectReady,
  onGoHome,
}: Props) {
  const [items, setItems] = useState<ReadyBranchItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterCat, setFilterCat] = useState<'all' | CategoryId>('all');
  const [togglingSelf, setTogglingSelf] = useState(false);

  const loadReadyBranches = useCallback(async () => {
    const { data } = await supabase
      .from('branch_ready')
      .select('category, combo_key, created_at')
      .eq('author', currentAuthor)
      .order('created_at', { ascending: false });

    const validEntries: ReadyBranchItem[] = [];
    const invalidRows: { category: CategoryId; combo_key: string }[] = [];

    for (const row of data || []) {
      const k = String(row.combo_key || '');
      const cat: CategoryId = isValidCategory(row.category) ? row.category : 'fantasies';
      if (!k) continue;

      const catFantasies = fantasies.filter((f) => f.category === cat);
      const isRoot = k === '__GLOBAL__' || isCategoryRootKey(k);

      if (isRoot) {
        const meta = CATEGORIES_META[cat];
        validEntries.push({
          category: cat,
          comboKey: k,
          words: [],
          displayWords: [`${meta.icon} ${meta.title}`],
        });
        continue;
      }

      const rawWords = k.split('|||').filter(Boolean);
      const words = resolveDisplayWords(rawWords, catFantasies);

      if (isPathPossible(catFantasies, words)) {
        validEntries.push({
          category: cat,
          comboKey: k,
          words,
          displayWords: words,
        });
      } else {
        invalidRows.push({ category: cat, combo_key: k });
      }
    }

    if (invalidRows.length > 0) {
      await Promise.all(
        invalidRows.map((inv) =>
          supabase
            .from('branch_ready')
            .delete()
            .eq('author', currentAuthor)
            .eq('category', inv.category)
            .eq('combo_key', inv.combo_key)
        )
      );
    }

    setItems(validEntries);
    setLoading(false);
  }, [currentAuthor, fantasies]);

  useEffect(() => {
    setLoading(true);
    loadReadyBranches();

    const channel = supabase
      .channel(`my_ready_${currentAuthor}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'branch_ready', filter: `author=eq.${currentAuthor}` },
        () => {
          loadReadyBranches();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [currentAuthor, loadReadyBranches]);

  const activeItem =
    activeReadyKey !== null
      ? items.find(
          (it) => it.category === activeCategory && it.comboKey === activeReadyKey
        ) || null
      : null;

  const activeWords = (() => {
    if (activeReadyKey === null) return [];
    if (activeItem) return activeItem.words;
    if (
      activeReadyKey === '__GLOBAL__' ||
      isCategoryRootKey(activeReadyKey) ||
      activeReadyKey === ''
    ) {
      return [];
    }
    const catFantasies = fantasies.filter((f) => f.category === activeCategory);
    return resolveDisplayWords(activeReadyKey.split('|||').filter(Boolean), catFantasies);
  })();

  const isCurrentlyReady =
    activeReadyKey !== null &&
    items.some((it) => it.category === activeCategory && it.comboKey === activeReadyKey);

  const handleToggleSelfInScreen = async (): Promise<boolean> => {
    if (!activeReadyKey || !currentAuthor || togglingSelf) return false;
    setTogglingSelf(true);

    if (isCurrentlyReady) {
      setItems((prev) =>
        prev.filter(
          (it) => !(it.category === activeCategory && it.comboKey === activeReadyKey)
        )
      );
      const { error } = await supabase
        .from('branch_ready')
        .delete()
        .eq('category', activeCategory)
        .eq('combo_key', activeReadyKey)
        .eq('author', currentAuthor);

      setTogglingSelf(false);
      if (error) {
        alert('Ошибка: ' + error.message);
        await loadReadyBranches();
        return false;
      }
      return true;
    } else {
      const { error } = await supabase
        .from('branch_ready')
        .upsert([{ category: activeCategory, combo_key: activeReadyKey, author: currentAuthor }]);

      setTogglingSelf(false);
      if (error) {
        alert('Ошибка: ' + error.message);
        return false;
      }
      await loadReadyBranches();
      return true;
    }
  };

  const handleCloseReadyScreen = () => {
    onSelectReady(activeCategory, null);
    loadReadyBranches();
  };

  const filteredItems =
    filterCat === 'all' ? items : items.filter((it) => it.category === filterCat);

  return (
    <div className="feed-container">
      <div className="nav-actions">
        <button type="button" className="btn-ghost nav-btn" onClick={onGoHome}>
          ← В главное меню
        </button>
      </div>
      <div className="breadcrumbs">Готов к диалогу</div>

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
        <p className="empty-text">Загружаем...</p>
      ) : filteredItems.length === 0 ? (
        <p className="empty-text">
          {filterCat === 'all'
            ? 'Ты пока не отметился ни в одной ветке.'
            : `В категории «${CATEGORIES_META[filterCat].title}» отметок нет.`}
        </p>
      ) : (
        filteredItems.map((item) => {
          const cat = CATEGORIES_META[item.category];
          const uid = `${item.category}::${item.comboKey}`;
          return (
            <div
              key={uid}
              className={`fantasy-item chat-room-card ${cat.themeClass}`}
              onClick={() => onSelectReady(item.category, item.comboKey)}
            >
              <div className="cat-badge-row">
                <span className="cat-badge-pill">
                  {cat.icon} {cat.title}
                </span>
              </div>

              <div className="chat-room-top">
                <div className="crumb-pills-list" style={{ justifyContent: 'flex-start' }}>
                  {item.displayWords.map((w, i) => (
                    <span key={i} className="crumb-subpill">
                      {w}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          );
        })
      )}

      {activeReadyKey !== null && (
        <ReadyScreen
          category={activeCategory}
          path={activeWords}
          comboKey={activeReadyKey}
          currentAuthor={currentAuthor}
          isReady={isCurrentlyReady}
          readyToggling={togglingSelf}
          onToggleReady={handleToggleSelfInScreen}
          onClose={handleCloseReadyScreen}
        />
      )}
    </div>
  );
}
