import React, { useState } from 'react';
import { type CategoryId, type Fantasy } from './Types';
import { CATEGORY_LIST, CATEGORIES_META } from './Catalog';

interface Props {
  items: Fantasy[];
  deletingId: string | null;
  onEdit: (item: Fantasy) => void;
  onDelete: (id: string) => void;
}

export default function MyList({ items, deletingId, onEdit, onDelete }: Props) {
  const [filterCat, setFilterCat] = useState<'all' | CategoryId>('all');

  const filtered =
    filterCat === 'all' ? items : items.filter((item) => item.category === filterCat);

  return (
    <div className="feed-container">
      <div className="breadcrumbs">Мои публикации</div>

      <div className="cat-filter-bar">
        <button
          type="button"
          className={`cat-filter-btn ${filterCat === 'all' ? 'active' : ''}`}
          onClick={() => setFilterCat('all')}
        >
          Все
        </button>
        {CATEGORY_LIST.map((cat) => (
          <button
            key={cat.id}
            type="button"
            className={`cat-filter-btn ptheme-${cat.id} ${filterCat === cat.id ? 'active' : ''}`}
            onClick={() => setFilterCat(cat.id)}
            title={cat.title}
          >
            {cat.icon}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <p className="empty-text">
          {filterCat === 'all'
            ? 'Ты пока не создал ни одной записи.'
            : 'В этой категории у тебя пока нет записей.'}
        </p>
      ) : (
        filtered.map((item) => {
          const meta = CATEGORY_META[item.category] || CATEGORIES_META.fantasies;
          return (
            <div key={item.id} className={`fantasy-item ptheme-${meta.id}`}>
              <div className="cat-item-badge">
                <span>{meta.icon}</span>
                <span>{meta.title}</span>
              </div>
              <div className="fantasy-steps">
                {item.steps.map((floor, fIdx) => (
                  <div
                    key={fIdx}
                    className={`floor-pill floor-pill-color-${fIdx % 3} ${
                      floor.mode === 'any' ? 'is-any-floor' : ''
                    }`}
                  >
                    {floor.mode === 'any' && (
                      <span className="floor-mode-tag" title="Один из">
                        1/
                      </span>
                    )}
                    {floor.words.map((block, bIdx) => (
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
