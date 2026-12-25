import React from 'react';
import { type CategoryId } from './Types';
import { CATEGORIES_META, CATEGORY_LIST } from './Catalog';

const HUB_CARD_CLASS: Record<CategoryId, string> = {
  startups: 'theme-startups',
  travel: 'theme-travel',
  stories: 'theme-stories',
  fantasies: 'theme-fantasies',
};

interface Props {
  onOpenCategory: (cat: CategoryId) => void;
}

export default function Hub({ onOpenCategory }: Props) {
  return (
    <div className="hub-container">
      <div className="hub-main-title">Главное меню</div>

      <div className="hub-grid">
        {CATEGORY_LIST.map((cat) => (
          <div
            key={cat.id}
            className={`hub-card ${HUB_CARD_CLASS[cat.id]}`}
            onClick={() => onOpenCategory(cat.id)}
          >
            <div className="hub-card-icon">{cat.icon}</div>
            <div className="hub-card-body">
              <div className="hub-card-title">{cat.title}</div>
              <div className="hub-card-sub">{CATEGORIES_META[cat.id].subtitle}</div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
