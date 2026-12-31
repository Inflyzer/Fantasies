import React from 'react';
import { type ProfileThemeId } from './Types';

const THEME_IDS: { id: ProfileThemeId; label: string }[] = [
  { id: 'malachite', label: 'Изумруд' },
  { id: 'startups', label: 'Небоскрёбы' },
  { id: 'travel', label: 'Закат' },
  { id: 'stories', label: 'Тёмное дерево' },
  { id: 'fantasies', label: 'Фантазии' },
];

interface Props {
  profileTheme: ProfileThemeId;
  disabled?: boolean;
  onSelectTheme: (theme: ProfileThemeId) => void;
}

export default function Themebar({
  profileTheme,
  disabled = false,
  onSelectTheme,
}: Props) {
  return (
    <div className="profile-theme-bar">
      {THEME_IDS.map((sw) => {
        const active = sw.id === profileTheme;
        return (
          <button
            key={sw.id}
            type="button"
            className={`profile-theme-sq swatch-${sw.id} ${active ? 'active' : ''}`}
            disabled={disabled}
            onClick={() => onSelectTheme(sw.id)}
            aria-label={sw.label}
          />
        );
      })}
    </div>
  );
}
