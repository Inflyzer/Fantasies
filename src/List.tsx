import React, { useState } from 'react';
import { type Fantasy } from './Edit';
import { CATEGORIES_META, CATEGORY_LIST, type CategoryId } from './Link';

interface Props {
  items: Fantasy[];
  deletingId: string | null;
  onEdit: (item: Fantasy) => void;
  onDelete: (id: string) => void;
}

export default function MyList({ items, deletingId, onEdit, onDelete }: Props) {
  const [filterCat, setFilterCat] = useState<'all' | CategoryId>('all');

  const filteredItems =
    filterCat === 'all' ? items : items.filter((it) => it.category === filterCat);

  return (
    <div className="feed-container">
      <div className="breadcrumbs">Мои публикации</div>

      <div className="cat-filter-bar">
        <button
          type="button"
          className={`cat-filter-btn ${filterCat === 'all' ? 'active' : ''}`}
          onClick={() => setFilterCat('all')}
        >
          Все ({items.length})
        </button>
        {CATEGORY_LIST.map((catId) => {
          const cat = CATEGORIES_META[catId];
          const count = items.filter((it) => it.category === catId).length;
          return (
            <button
              key={catId}
              type="button"
              className={`cat-filter-btn ${cat.themeClass} ${filterCat === catId ? 'active' : ''}`}
              onClick={() => setFilterCat(catId)}
              title={cat.title}
            >
              <span>{cat.icon}</span>
              {count > 0 && <span className="cat-filter-count">{count}</span>}
            </button>
          );
        })}
      </div>

      {filteredItems.length === 0 ? (
        <p className="empty-text">
          {filterCat === 'all'
            ? 'Ты пока ничего не опубликовал.'
            : `В категории «${CATEGORIES_META[filterCat].shortTitle}» пока пусто.`}
        </p>
      ) : (
        filteredItems.map((item) => {
          const cat = CATEGORIES_META[item.category];
          return (
            <div key={item.id} className={`fantasy-item ${cat.themeClass}`}>
              <div className="cat-badge-row">
                <span className="cat-badge-pill">
                  {cat.icon} {cat.shortTitle}
                </span>
              </div>

              <div className="fantasy-steps">
                {item.steps.map((floor, fIdx) => (
                  <div key={fIdx} className={`floor-pill floor-pill-color-${fIdx % 3}`}>
                    {floor.map((block, bIdx) => (
                      <span key={bIdx} className="block-subpill">
                        {block}
                      </span>
                    ))}
                  </div>
                ))}
              </div>

              <div className="item-actions">
                <button type="button" className="btn-ghost edit-item-btn" onClick={() => onEdit(item)}>
                  Изменить
                </button>
                <button
                  type="button"
                  className="btn-ghost delete-item-btn"
                  disabled={deletingId === item.id}
                  onClick={() => onDelete(item.id)}
                >
                  {deletingId === item.id ? '...' : 'Удалить'}
                </button>
              </div>
            </div>
          );
        })
      )}
    </div>
  );
}
