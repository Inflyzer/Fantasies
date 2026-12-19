import React, { useState, useEffect, useCallback, useRef } from 'react';
import { supabase } from './Db';
import { startChatFileUpload, deleteChatFiles } from './Send';
import { buildProfileShareUrl, shareLink } from './Link';

export interface UserPhoto {
  id: string;
  author: string;
  url: string;
  storage_path: string;
  created_at: string;
}

interface Props {
  profileAuthor: string;
  currentAuthor: string;
  onGoFeed: () => void;
}

const MAX_PHOTO_SIZE = 20 * 1024 * 1024; // 20 МБ

export default function Profile({ profileAuthor, currentAuthor, onGoFeed }: Props) {
  const isOwner = profileAuthor.toLowerCase() === currentAuthor.toLowerCase();
  const [photos, setPhotos] = useState<UserPhoto[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploadingPct, setUploadingPct] = useState<number | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const loadPhotos = useCallback(async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('user_photos')
      .select('id, author, url, storage_path, created_at')
      .eq('author', profileAuthor)
      .order('created_at', { ascending: false });

    if (!error && data) {
      setPhotos(data);
    }
    setLoading(false);
  }, [profileAuthor]);

  useEffect(() => {
    loadPhotos();
  }, [loadPhotos]);

  const handleFilesPick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = Array.from(e.target.files || []);
    e.target.value = '';
    if (raw.length === 0 || !isOwner) return;

    const valid: File[] = [];
    for (const f of raw) {
      if (!f.type.startsWith('image/')) {
        alert(`Файл «${f.name}» не является фотографией и пропущен.`);
      } else if (f.size > MAX_PHOTO_SIZE) {
        alert(`Фото «${f.name}» больше 20 МБ и пропущено.`);
      } else {
        valid.push(f);
      }
    }

    if (valid.length === 0) return;

    for (let i = 0; i < valid.length; i++) {
      const file = valid[i];
      setUploadingPct(0);
      const { promise } = startChatFileUpload(file, (pct) => {
        setUploadingPct(pct);
      });

      const { attachment, error } = await promise;
      if (error || !attachment) {
        alert(`Ошибка загрузки «${file.name}»: ${error || 'Неизвестная ошибка'}`);
        continue;
      }

      const { data: inserted, error: dbErr } = await supabase
        .from('user_photos')
        .insert([
          {
            author: currentAuthor,
            url: attachment.url,
            storage_path: attachment.storagePath,
          },
        ])
        .select('id, author, url, storage_path, created_at')
        .single();

      if (dbErr) {
        alert('Ошибка сохранения фото: ' + dbErr.message);
        await deleteChatFiles([attachment.storagePath]);
      } else if (inserted) {
        setPhotos((prev) => [inserted, ...prev]);
      }
    }

    setUploadingPct(null);
  };

  const handleDeletePhoto = async (e: React.MouseEvent, photo: UserPhoto) => {
    e.stopPropagation();
    if (!isOwner || deletingId) return;
    if (!confirm('Удалить эту фотографию?')) return;

    setDeletingId(photo.id);
    const { error } = await supabase.from('user_photos').delete().eq('id', photo.id);

    if (error) {
      alert('Ошибка удаления: ' + error.message);
    } else {
      setPhotos((prev) => prev.filter((p) => p.id !== photo.id));
      if (photo.storage_path) {
        await deleteChatFiles([photo.storage_path]);
      }
    }
    setDeletingId(null);
  };

  const handleShare = () => {
    const url = buildProfileShareUrl(profileAuthor);
    shareLink(url, `Страница пользователя ${profileAuthor}`, () => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  return (
    <div className="feed-container">
      <div className="profile-banner">
        <div className="profile-banner-top">
          <div className="profile-big-avatar">{profileAuthor[0]?.toUpperCase()}</div>
          <div className="profile-banner-info">
            <div className="profile-banner-name">{profileAuthor}</div>
            <div className="profile-banner-sub">
              {isOwner ? 'Моя страница' : 'Страница пользователя'} • Фото: {photos.length}
            </div>
          </div>
        </div>

        <div className="profile-banner-actions">
          {isOwner && (
            <>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                multiple
                style={{ display: 'none' }}
                onChange={handleFilesPick}
              />
              <button
                type="button"
                className="btn-pink profile-upload-btn"
                disabled={uploadingPct !== null}
                onClick={() => fileInputRef.current?.click()}
              >
                {uploadingPct !== null ? `Загрузка ${uploadingPct}%...` : '+ Добавить фото'}
              </button>
            </>
          )}
          <button
            type="button"
            className="btn-ghost profile-share-btn"
            onClick={handleShare}
            title="Поделиться страницей"
          >
            {copied ? '✓ Ссылка скопирована' : '↗ Поделиться'}
          </button>
        </div>

        {!isOwner && (
          <button type="button" className="btn-ghost profile-own-btn" onClick={onGoFeed}>
            В главное меню
          </button>
        )}
      </div>

      {loading ? (
        <p className="empty-text">Загружаем фотографии...</p>
      ) : photos.length === 0 ? (
        <p className="empty-text">
          {isOwner
            ? 'У тебя пока нет фотографий. Нажми «+ Добавить фото», чтобы загрузить первые.'
            : 'Пользователь пока не добавил ни одной фотографии.'}
        </p>
      ) : (
        <div className="photo-grid">
          {photos.map((photo) => (
            <div
              key={photo.id}
              className="photo-grid-item"
              onClick={() => setPreviewUrl(photo.url)}
            >
              <img src={photo.url} alt="" loading="lazy" />
              {isOwner && (
                <button
                  type="button"
                  className="photo-del-btn"
                  disabled={deletingId === photo.id}
                  onClick={(e) => handleDeletePhoto(e, photo)}
                  title="Удалить фото"
                >
                  {deletingId === photo.id ? '…' : '✕'}
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      {previewUrl && (
        <div className="img-lightbox" onClick={() => setPreviewUrl(null)}>
          <img src={previewUrl} alt="Просмотр" />
        </div>
      )}
    </div>
  );
}
