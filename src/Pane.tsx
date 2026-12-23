import React, { useRef } from 'react';
import { type UserPhoto } from './ProfileHook';
import { type SortMode } from './Sort';
import Top from './Top';
import Deck from './Deck';
import Slide from './Slide';
import { IconPlus } from './Icons';

interface Props {
  isOwner: boolean;
  profileAuthor: string;
  photos: UserPhoto[];
  currentIndex: number;
  displayedCount: number;
  activePhoto: UserPhoto | null;
  isActiveAvatar: boolean;
  sortMode: SortMode;
  reordering: boolean;
  uploadingPct: number | null;
  deletingId: string | null;
  deletingAll: boolean;
  savingOrder: boolean;
  settingAvatar: boolean;
  slideAnim: 'none' | 'next' | 'prev';
  onStartEdit: () => void;
  onCancelEdit: () => void;
  onToggleSortView: () => void;
  onPrev: () => void;
  onNext: () => void;
  onGoFirst: () => void;
  onMakeFirst: () => void;
  onShowGrid: () => void;
  onSetAvatar: (photo: UserPhoto) => void;
  onUploadFiles: (files: File[]) => void;
  onDelete: (photo: UserPhoto) => void;
}

export default function Pane(props: Props) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!props.activePhoto) return null;

  const handleFilesPick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = Array.from(e.target.files || []);
    e.target.value = '';
    props.onUploadFiles(raw);
  };

  const addBtn = props.isOwner && (
    <button
      type="button"
      className="btn-pink album-bar-btn"
      disabled={props.uploadingPct !== null || props.deletingAll || props.savingOrder}
      onClick={() => fileInputRef.current?.click()}
      aria-label="Добавить"
    >
      {props.uploadingPct !== null ? (
        <span className="album-pct-label">{props.uploadingPct}%</span>
      ) : (
        <IconPlus />
      )}
    </button>
  );

  return (
    <div className="album-carousel-layer">
      <div className="album-inner">
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          multiple
          style={{ display: 'none' }}
          onChange={handleFilesPick}
        />

        <Top
          isOwner={props.isOwner}
          loading={false}
          photosCount={props.photos.length}
          displayedCount={props.displayedCount}
          viewMode="carousel"
          currentIndex={props.currentIndex}
          sortMode={props.sortMode}
          reordering={props.reordering}
          savingOrder={props.savingOrder || props.deletingAll}
          onStartEdit={props.onStartEdit}
          onCancelEdit={props.onCancelEdit}
          onToggleSortView={props.onToggleSortView}
          onBack={() => window.history.back()}
        />

        <Deck
          photos={props.photos}
          currentIndex={props.currentIndex}
          slideAnim={props.slideAnim}
          onPrev={props.onPrev}
          onNext={props.onNext}
        />

        <div className="album-bottom-bar">
          <Slide
            isOwner={props.isOwner}
            profileAuthor={props.profileAuthor}
            currentIndex={props.currentIndex}
            photosCount={props.displayedCount}
            activePhoto={props.activePhoto}
            isActiveAvatar={props.isActiveAvatar}
            deletingId={props.deletingId}
            savingOrder={props.savingOrder}
            settingAvatar={props.settingAvatar}
            addBtn={addBtn}
            onPrev={props.onPrev}
            onNext={props.onNext}
            onGoFirst={props.onGoFirst}
            onMakeFirst={props.onMakeFirst}
            onShowGrid={props.onShowGrid}
            onSetAvatar={props.onSetAvatar}
            onDelete={props.onDelete}
          />
        </div>
      </div>
    </div>
  );
}
