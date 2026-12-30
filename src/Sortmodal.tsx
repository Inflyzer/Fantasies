import React from 'react';
import { useHistoryGuard } from './History';

export type FeedSortField =
  | 'next'
  | 'chat'
  | 'ready'
  | 'bookmark'
  | 'like'
  | 'share';

export type FeedSortDir = 'desc' | 'asc';

export interface FeedSortConfig {
  field: FeedSortField;
  dir: FeedSortDir;
}

export const DEFAULT_FEED_SORT: FeedSortConfig = {
  field: 'next',
  dir: 'desc',
};

const VALID_FIELDS: FeedSortField[] = [
  'next',
  'chat',
  'ready',
  'bookmark',
  'like',
  'share',
];

function getSortStorageKey(author: string): string {
  const clean = author.trim().toLowerCase() || 'guest';
  return `app_feed_sort_v1::${clean}`;
}

export function loadFeedSort(author: string): FeedSortConfig {
  try {
    const raw = localStorage.getItem(getSortStorageKey(author));
    if (!raw) return DEFAULT_FEED_SORT;
    const parsed = JSON.parse(raw);
    const field = VALID_FIELDS.includes(parsed?.field) ? parsed.field : 'next';
    const dir: FeedSortDir = parsed?.dir === 'asc' ? 'asc' : 'desc';
    return { field, dir };
  } catch {
    return DEFAULT_FEED_SORT;
  }
}

export function saveFeedSort(author: string, config: FeedSortConfig): void {
  try {
    localStorage.setItem(getSortStorageKey(author), JSON.stringify(config));
  } catch {}
}

const ArrowDownNotched = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M12 20L3.5 5.5L12 9.8L20.5 5.5L12 20Z" />
  </svg>
);

const ArrowUpNotched = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M12 4L20.5 18.5L12 14.2L3.5 18.5L12 4Z" />
  </svg>
);

const ChatIcon = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
  </svg>
);

const PeopleIcon = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
    <circle cx="9" cy="7" r="4" />
    <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
    <path d="M16 3.13a4 4 0 0 1 0 7.75" />
  </svg>
);

const StarIcon = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
    <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
  </svg>
);

const HeartIcon = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
  </svg>
);

interface SortRowMeta {
  field: FeedSortField;
  label: string;
  icon: React.ReactNode;
}

const SORT_ROWS: SortRowMeta[] = [
  { field: 'next', label: 'Продолжения', icon: <span style={{ fontWeight: 800, fontSize: 15, lineHeight: 1 }}>↳</span> },
  { field: 'chat', label: 'Чаты', icon: <ChatIcon /> },
  { field: 'ready', label: 'Готовы к диалогу', icon: <PeopleIcon /> },
  { field: 'bookmark', label: 'Закладки', icon: <StarIcon /> },
  { field: 'like', label: 'Лайки', icon: <HeartIcon /> },
  { field: 'share', label: 'Репосты', icon: <span style={{ fontWeight: 800, fontSize: 15, lineHeight: 1 }}>↗</span> },
];

interface Props {
  open: boolean;
  value: FeedSortConfig;
  onSelect: (next: FeedSortConfig) => void;
  onClose: () => void;
}

export default function Sortmodal({ open, value, onSelect, onClose }: Props) {
  useHistoryGuard(open, '__feedSortModal', () => {
    onClose();
    return true;
  });

  if (!open) return null;

  const handleClose = () => {
    if (window.history.state?.__feedSortModal) {
      window.history.back();
      return;
    }
    onClose();
  };

  const handlePick = (field: FeedSortField, dir: FeedSortDir) => {
    onSelect({ field, dir });
    handleClose();
  };

  return (
    <div className="city-modal-backdrop" onClick={handleClose}>
      <div className="glass-box sort-modal-box" onClick={(e) => e.stopPropagation()}>
        <div className="sort-modal-list">
          {SORT_ROWS.map((row) => {
            const isDescActive = value.field === row.field && value.dir === 'desc';
            const isAscActive = value.field === row.field && value.dir === 'asc';
            const isRowActive = isDescActive || isAscActive;

            return (
              <div key={row.field} className={`sort-modal-row ${isRowActive ? 'is-active' : ''}`}>
                <button
                  type="button"
                  className={`sort-dir-btn ${isDescActive ? 'is-selected' : ''}`}
                  onClick={() => handlePick(row.field, 'desc')}
                  aria-label={`${row.label}: от большего к меньшему`}
                >
                  <ArrowDownNotched />
                </button>

                <div className="sort-row-center">
                  <span className="sort-row-icon">{row.icon}</span>
                  <span className="sort-row-label">{row.label}</span>
                </div>

                <button
                  type="button"
                  className={`sort-dir-btn ${isAscActive ? 'is-selected' : ''}`}
                  onClick={() => handlePick(row.field, 'asc')}
                  aria-label={`${row.label}: от меньшего к большему`}
                >
                  <ArrowUpNotched />
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
