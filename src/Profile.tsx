import React, { useMemo, useState } from 'react';
import { type ProfileThemeId, type RouteView, type UserGender } from './Types';
import { buildProfileShareUrl } from './Routes';
import { useShareCopy } from './Share';
import { useProfilePhotos } from './Albumhook';
import { useHistoryGuard } from './History';
import { CITIES_LIST } from './Cities';
import Album from './Album';
import Stage from './Stage';

const THEME_IDS: { id: ProfileThemeId; label: string }[] = [
  { id: 'malachite', label: 'Изумруд' },
  { id: 'startups', label: 'Небоскрёбы' },
  { id: 'travel', label: 'Закат' },
  { id: 'stories', label: 'Тёмное дерево' },
  { id: 'fantasies', label: 'Фантазии' },
];

const GENDER_OPTIONS: { id: UserGender; emoji: string; label: string }[] = [
  { id: 'male', emoji: '♂️', label: 'Мужчина' },
  { id: 'female', emoji: '♀️', label: 'Женщина' },
];

const MONTHS_LIST: { val: number; label: string }[] = [
  { val: 1, label: 'Январь' },
  { val: 2, label: 'Февраль' },
  { val: 3, label: 'Март' },
  { val: 4, label: 'Апрель' },
  { val: 5, label: 'Май' },
  { val: 6, label: 'Июнь' },
  { val: 7, label: 'Июль' },
  { val: 8, label: 'Август' },
  { val: 9, label: 'Сентябрь' },
  { val: 10, label: 'Октябрь' },
  { val: 11, label: 'Ноябрь' },
  { val: 12, label: 'Декабрь' },
];

function getDaysInMonth(year: number, month: number): number {
  return new Date(year, month, 0).getDate();
}

function formatBirthDateDigits(iso: string | null): string {
  if (!iso) return '';
  const [y, m, d] = iso.split('-');
  if (!y || !m || !d) return iso;
  return `${d}.${m}.${y}`;
}

interface Props {
  profileAuthor: string;
  currentAuthor: string;
  albumMode: 'grid' | 'carousel' | null;
  albumIndex: number;
  albumFromGrid: boolean;
  myCount: number;
  totalUnread: number;
  directUnread: number;
  profileTheme: ProfileThemeId;
  onSelectTheme: (theme: ProfileThemeId) => void;
  onGoTo: (nextView: RouteView) => void;
  onOpenDirectWith: (peerAuthor: string) => void;
  onSignOut: () => void;
  onDeleteAccount: () => void;
  onAlbumChange: (mode: 'grid' | 'carousel' | null, idx: number, fromGrid: boolean) => void;
  onAvatarUpdated?: (url: string | null) => void;
  onGoFeed: () => void;
}

export default function Profile({
  profileAuthor,
  currentAuthor,
  albumMode,
  albumIndex,
  albumFromGrid,
  myCount,
  profileTheme,
  onSelectTheme,
  onGoTo,
  onOpenDirectWith,
  onSignOut,
  onDeleteAccount,
  onAlbumChange,
  onAvatarUpdated,
  onGoFeed,
}: Props) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [cityPickerOpen, setCityPickerOpen] = useState(false);
  const [cityQuery, setCityQuery] = useState('');
  const [genderPickerOpen, setGenderPickerOpen] = useState(false);
  const [ageModalOpen, setAgeModalOpen] = useState(false);

  const currentYear = new Date().getFullYear();
  const [draftDay, setDraftDay] = useState(15);
  const [draftMonth, setDraftMonth] = useState(6);
  const [draftYear, setDraftYear] = useState(currentYear - 25);

  const {
    isOwner,
    photos,
    avatarUrl,
    city,
    gender,
    birthDate,
    savingCity,
    savingGender,
    savingBirthDate,
    updateCity,
    updateGender,
    updateBirthDate,
    loading,
    uploadingPct,
    deletingId,
    savingOrder,
    settingAvatar,
    setAsAvatar,
    uploadPhotos,
    deletePhoto,
    savePhotosOrder,
  } = useProfilePhotos(profileAuthor, currentAuthor, onAvatarUpdated);

  useHistoryGuard(cityPickerOpen, '__cityPicker', () => {
    setCityPickerOpen(false);
    setCityQuery('');
    return true;
  });

  useHistoryGuard(genderPickerOpen, '__genderPicker', () => {
    setGenderPickerOpen(false);
    return true;
  });

  useHistoryGuard(ageModalOpen, '__ageModal', () => {
    setAgeModalOpen(false);
    return true;
  });

  const filteredCities = useMemo(() => {
    const q = cityQuery.trim().toLowerCase();
    if (!q) return CITIES_LIST;
    return CITIES_LIST.filter((c) => c.toLowerCase().includes(q));
  }, [cityQuery]);

  const yearsList = useMemo(() => {
    const arr: number[] = [];
    for (let y = currentYear - 14; y >= currentYear - 100; y--) {
      arr.push(y);
    }
    return arr;
  }, [currentYear]);

  const maxDays = getDaysInMonth(draftYear, draftMonth);
  const clampedDay = Math.min(draftDay, maxDays);

  const daysList = useMemo(() => {
    const arr: number[] = [];
    for (let d = 1; d <= maxDays; d++) arr.push(d);
    return arr;
  }, [maxDays]);

  const openCityPicker = () => {
    if (!isOwner) return;
    setCityQuery('');
    setCityPickerOpen(true);
  };

  const closeCityPicker = () => {
    if (window.history.state?.__cityPicker) {
      window.history.back();
      return;
    }
    setCityPickerOpen(false);
    setCityQuery('');
  };

  const handlePickCity = async (selected: string | null) => {
    const ok = await updateCity(selected);
    if (ok) closeCityPicker();
  };

  const openGenderPicker = () => {
    if (!isOwner) return;
    setGenderPickerOpen(true);
  };

  const closeGenderPicker = () => {
    if (window.history.state?.__genderPicker) {
      window.history.back();
      return;
    }
    setGenderPickerOpen(false);
  };

  const handlePickGender = async (selected: UserGender | null) => {
    const ok = await updateGender(selected);
    if (ok) closeGenderPicker();
  };

  const openAgeAction = () => {
    if (!isOwner && !birthDate) return;
    if (isOwner) {
      if (birthDate) {
        const [y, m, d] = birthDate.split('-').map(Number);
        if (y && m && d) {
          setDraftYear(y);
          setDraftMonth(m);
          setDraftDay(d);
        }
      } else {
        setDraftYear(currentYear - 25);
        setDraftMonth(6);
        setDraftDay(15);
      }
    }
    setAgeModalOpen(true);
  };

  const closeAgeModal = () => {
    if (window.history.state?.__ageModal) {
      window.history.back();
      return;
    }
    setAgeModalOpen(false);
  };

  const handleSaveBirthDate = async () => {
    const iso = `${draftYear}-${String(draftMonth).padStart(2, '0')}-${String(clampedDay).padStart(2, '0')}`;
    const ok = await updateBirthDate(iso);
    if (ok) closeAgeModal();
  };

  const handleClearBirthDate = async () => {
    const ok = await updateBirthDate(null);
    if (ok) closeAgeModal();
  };

  const { isCopied, triggerShare } = useShareCopy();

  const handleShare = () => {
    triggerShare(buildProfileShareUrl(profileAuthor), `Страница пользователя ${profileAuthor}`);
  };

  const handleBack = () => {
    setMenuOpen(false);
    if (window.history.length > 1) {
      window.history.back();
    } else {
      onGoFeed();
    }
  };

  const handleOpenGallery = () => {
    setMenuOpen(false);
    onAlbumChange('grid', 0, false);
  };

  const runMenuAction = (fn: () => void) => {
    setMenuOpen(false);
    fn();
  };

  return (
    <div className="feed-container profile-page-wrap">
      {menuOpen && (
        <div
          className="profile-menu-backdrop"
          onTouchStart={(e) => e.stopPropagation()}
          onMouseDown={(e) => e.stopPropagation()}
          onClick={() => setMenuOpen(false)}
        />
      )}

      <div className="profile-top-bar">
        <button
          type="button"
          className="btn-ghost profile-sq-btn"
          onClick={handleBack}
          aria-label="Назад"
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
            <line x1="19" y1="12" x2="5" y2="12" />
            <polyline points="12 19 5 12 12 5" />
          </svg>
        </button>

        <button
          type="button"
          className="breadcrumbs profile-top-title profile-top-title-btn"
          onClick={handleOpenGallery}
          aria-label="Открыть галерею"
        >
          {profileAuthor}
        </button>

        <div className="profile-menu-anchor">
          <button
            type="button"
            className="btn-ghost profile-sq-btn"
            onClick={() => setMenuOpen((v) => !v)}
            aria-label="Меню профиля"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="8" y1="6" x2="21" y2="6" />
              <line x1="8" y1="12" x2="21" y2="12" />
              <line x1="8" y1="18" x2="21" y2="18" />
              <circle cx="4" cy="6" r="1" fill="currentColor" stroke="none" />
              <circle cx="4" cy="12" r="1" fill="currentColor" stroke="none" />
              <circle cx="4" cy="18" r="1" fill="currentColor" stroke="none" />
            </svg>
          </button>

          {menuOpen && (
            <div className="profile-dropdown-menu">
              {isOwner ? (
                <>
                  <button
                    type="button"
                    className="profile-dropdown-item"
                    onClick={() => runMenuAction(() => onGoTo('manage'))}
                  >
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
                      <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
                    </svg>
                    <span>Мои желания ({myCount})</span>
                  </button>

                  <button
                    type="button"
                    className="profile-dropdown-item"
                    onClick={() => runMenuAction(handleShare)}
                  >
                    {isCopied() ? (
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                        <polyline points="20 6 9 17 4 12" />
                      </svg>
                    ) : (
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
                        <line x1="7" y1="17" x2="17" y2="7" />
                        <polyline points="7 7 17 7 17 17" />
                      </svg>
                    )}
                    <span>{isCopied() ? 'Ссылка скопирована' : 'Поделиться'}</span>
                  </button>

                  <div className="profile-dropdown-divider" />

                  <button
                    type="button"
                    className="profile-dropdown-item"
                    onClick={() => runMenuAction(onSignOut)}
                  >
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                      <polyline points="16 17 21 12 16 7" />
                      <line x1="21" y1="12" x2="9" y2="12" />
                    </svg>
                    <span>Выйти из аккаунта</span>
                  </button>

                  <button
                    type="button"
                    className="profile-dropdown-item is-danger"
                    onClick={() => runMenuAction(onDeleteAccount)}
                  >
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
                      <polyline points="3 6 5 6 21 6" />
                      <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
                      <path d="M10 11v6M14 11v6" />
                    </svg>
                    <span>Удалить аккаунт</span>
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    className="profile-dropdown-item"
                    onClick={() => runMenuAction(() => onOpenDirectWith(profileAuthor))}
                  >
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
                    </svg>
                    <span>Написать</span>
                  </button>

                  <button
                    type="button"
                    className="profile-dropdown-item"
                    onClick={() => runMenuAction(handleShare)}
                  >
                    {isCopied() ? (
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                        <polyline points="20 6 9 17 4 12" />
                      </svg>
                    ) : (
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
                        <line x1="7" y1="17" x2="17" y2="7" />
                        <polyline points="7 7 17 7 17 17" />
                      </svg>
                    )}
                    <span>{isCopied() ? 'Ссылка скопирована' : 'Поделиться'}</span>
                  </button>
                </>
              )}
            </div>
          )}
        </div>
      </div>

      {isOwner && (
        <div className="profile-theme-bar">
          {THEME_IDS.map((sw) => {
            const active = sw.id === profileTheme;
            return (
              <button
                key={sw.id}
                type="button"
                className={`profile-theme-sq swatch-${sw.id} ${active ? 'active' : ''}`}
                onClick={() => onSelectTheme(sw.id)}
                aria-label={sw.label}
              />
            );
          })}
        </div>
      )}

      <Stage
        profileAuthor={profileAuthor}
        photos={photos}
        avatarUrl={avatarUrl}
        city={city}
        gender={gender}
        birthDate={birthDate}
        isOwner={isOwner}
        loading={loading}
        onOpenCityPicker={openCityPicker}
        onOpenGenderPicker={openGenderPicker}
        onOpenAgeAction={openAgeAction}
        onAlbumChange={onAlbumChange}
      />

      {cityPickerOpen && isOwner && (
        <div className="city-modal-backdrop" onClick={closeCityPicker}>
          <div className="glass-box city-modal-box" onClick={(e) => e.stopPropagation()}>
            <div className="city-modal-head">
              <h3 className="city-modal-title">Выбор города</h3>
              <button
                type="button"
                className="city-modal-close"
                onClick={closeCityPicker}
                aria-label="Закрыть"
              >
                ✕
              </button>
            </div>

            <div className="search-box">
              <input
                className="input search-input"
                type="text"
                placeholder="Поиск города..."
                value={cityQuery}
                onChange={(e) => setCityQuery(e.target.value)}
                autoFocus
              />
              {cityQuery && (
                <button
                  type="button"
                  className="search-clear-btn"
                  onClick={() => setCityQuery('')}
                  aria-label="Очистить поиск"
                >
                  ×
                </button>
              )}
            </div>

            <div className="city-list-scroll">
              {filteredCities.length === 0 ? (
                <p className="empty-text" style={{ margin: '14px 0', fontSize: 13 }}>
                  Город не найден
                </p>
              ) : (
                filteredCities.map((item) => {
                  const isSelected = city === item;
                  return (
                    <button
                      key={item}
                      type="button"
                      className={`city-option-btn ${isSelected ? 'is-selected' : ''}`}
                      disabled={savingCity}
                      onClick={() => handlePickCity(item)}
                    >
                      <span>{item}</span>
                      {isSelected && <span className="city-option-check">✓</span>}
                    </button>
                  );
                })
              )}
            </div>

            {city && (
              <button
                type="button"
                className="btn-ghost city-clear-btn"
                disabled={savingCity}
                onClick={() => handlePickCity(null)}
              >
                {savingCity ? 'Сохраняем...' : 'Убрать город'}
              </button>
            )}
          </div>
        </div>
      )}

      {genderPickerOpen && isOwner && (
        <div className="city-modal-backdrop" onClick={closeGenderPicker}>
          <div className="glass-box city-modal-box" onClick={(e) => e.stopPropagation()}>
            <div className="city-modal-head">
              <h3 className="city-modal-title">Выбор пола</h3>
              <button
                type="button"
                className="city-modal-close"
                onClick={closeGenderPicker}
                aria-label="Закрыть"
              >
                ✕
              </button>
            </div>

            <div className="gender-options-list">
              {GENDER_OPTIONS.map((opt) => {
                const isSelected = gender === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    className={`city-option-btn ${isSelected ? 'is-selected' : ''}`}
                    disabled={savingGender}
                    onClick={() => handlePickGender(opt.id)}
                  >
                    <span className="gender-option-left">
                      <span className="gender-option-emoji">{opt.emoji}</span>
                      <span>{opt.label}</span>
                    </span>
                    {isSelected && <span className="city-option-check">✓</span>}
                  </button>
                );
              })}
            </div>

            {gender && (
              <button
                type="button"
                className="btn-ghost city-clear-btn"
                disabled={savingGender}
                onClick={() => handlePickGender(null)}
              >
                {savingGender ? 'Сохраняем...' : 'Не указывать'}
              </button>
            )}
          </div>
        </div>
      )}

      {ageModalOpen && (
        <div className="city-modal-backdrop" onClick={closeAgeModal}>
          <div className="glass-box city-modal-box" onClick={(e) => e.stopPropagation()}>
            <div className="city-modal-head">
              <h3 className="city-modal-title">Дата рождения</h3>
              <button
                type="button"
                className="city-modal-close"
                onClick={closeAgeModal}
                aria-label="Закрыть"
              >
                ✕
              </button>
            </div>

            {isOwner ? (
              <>
                <div className="birth-select-row">
                  <select
                    className="birth-select"
                    value={clampedDay}
                    onChange={(e) => setDraftDay(Number(e.target.value))}
                    aria-label="День"
                  >
                    {daysList.map((d) => (
                      <option key={d} value={d}>
                        {String(d).padStart(2, '0')}
                      </option>
                    ))}
                  </select>

                  <select
                    className="birth-select birth-select-month"
                    value={draftMonth}
                    onChange={(e) => setDraftMonth(Number(e.target.value))}
                    aria-label="Месяц"
                  >
                    {MONTHS_LIST.map((m) => (
                      <option key={m.val} value={m.val}>
                        {m.label}
                      </option>
                    ))}
                  </select>

                  <select
                    className="birth-select"
                    value={draftYear}
                    onChange={(e) => setDraftYear(Number(e.target.value))}
                    aria-label="Год"
                  >
                    {yearsList.map((y) => (
                      <option key={y} value={y}>
                        {y}
                      </option>
                    ))}
                  </select>
                </div>

                <button
                  type="button"
                  className="btn-pink"
                  style={{ padding: '12px', fontSize: 15 }}
                  disabled={savingBirthDate}
                  onClick={handleSaveBirthDate}
                >
                  {savingBirthDate ? 'Сохраняем...' : 'Сохранить'}
                </button>

                {birthDate && (
                  <button
                    type="button"
                    className="btn-ghost city-clear-btn"
                    disabled={savingBirthDate}
                    onClick={handleClearBirthDate}
                  >
                    {savingBirthDate ? 'Сохраняем...' : 'Не указывать'}
                  </button>
                )}
              </>
            ) : (
              <div className="birth-guest-view">
                <span className="birth-guest-emoji">🎂</span>
                <div className="birth-guest-date">{formatBirthDateDigits(birthDate)}</div>
              </div>
            )}
          </div>
        </div>
      )}

      {albumMode !== null && (
        <Album
          isOwner={isOwner}
          profileAuthor={profileAuthor}
          photos={photos}
          avatarUrl={avatarUrl}
          viewMode={albumMode}
          currentIndex={albumIndex}
          cameFromGrid={albumFromGrid}
          loading={loading}
          uploadingPct={uploadingPct}
          deletingId={deletingId}
          savingOrder={savingOrder}
          settingAvatar={settingAvatar}
          onSetAvatar={setAsAvatar}
          onUpload={uploadPhotos}
          onDelete={deletePhoto}
          onSaveOrder={savePhotosOrder}
          onStateChange={onAlbumChange}
        />
      )}
    </div>
  );
}
