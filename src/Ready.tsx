import React, { useEffect, useState } from 'react';
import { type CategoryId, type UserGender } from './Types';
import { supabase } from './Client';
import { CATEGORIES_META } from './Catalog';
import { getComboKey } from './Tree';
import { fetchUserIdentities, formatAuthorNick } from './Identity';
import { parseGender, parseBirthDate } from './Profiledata';
import { getGenderEmoji, calcAgeFromIso, formatLastSeenLabel } from './Usermeta';
import { useOutsideDismiss } from './Dismiss';
import { useHistoryGuard } from './History';
import { SparkArt } from './Arts';

export interface ReadyPersonItem {
  author: string;
  displayName: string;
  avatarUrl: string | null;
  gender: UserGender | null;
  age: number | null;
  city: string | null;
  lastSeenAt: string | null;
  createdAt: string;
}

interface Props {
  category: CategoryId;
  path: string[];
  currentAuthor: string;
  isJoined: boolean;
  toggling: boolean;
  onToggleJoin: () => Promise<void> | void;
  onClose: () => void;
}

export default function ReadyScreen({
  category,
  path,
  currentAuthor,
  isJoined,
  toggling,
  onToggleJoin,
  onClose,
}: Props) {
  const comboKey = getComboKey(path);
  const themeClass = CATEGORIES_META[category].themeClass;

  const [people, setPeople] = useState<ReadyPersonItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [menuOpen, setMenuOpen] = useState(false);
  const [nowMs, setNowMs] = useState(() => Date.now());

  const menuRef = useOutsideDismiss(menuOpen, () => setMenuOpen(false));

  useHistoryGuard(true, '__readyListOverlay', () => {
    onClose();
    return true;
  });

  useEffect(() => {
    const timer = window.setInterval(() => setNowMs(Date.now()), 30000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    let active = true;

    const loadPeople = async () => {
      const { data: rows } = await supabase
        .from('branch_ready')
        .select('author, created_at')
        .eq('category', category)
        .eq('combo_key', comboKey)
        .order('created_at', { ascending: false });

      if (!active) return;

      const list = rows || [];
      if (list.length === 0) {
        setPeople([]);
        setLoading(false);
        return;
      }

      const authors = Array.from(new Set(list.map((r: any) => String(r.author || '')).filter(Boolean)));

      const [identities, metaRes] = await Promise.all([
        fetchUserIdentities(authors),
        supabase
          .from('user_avatars')
          .select('author, city, gender, birth_date, last_seen_at')
          .in('author', authors),
      ]);

      if (!active) return;

      const metaMap = new Map<
        string,
        {
          city: string | null;
          gender: UserGender | null;
          birthDate: string | null;
          lastSeenAt: string | null;
        }
      >();

      for (const m of metaRes.data || []) {
        const key = String(m.author || '').trim().toLowerCase();
        if (!key) continue;
        metaMap.set(key, {
          city: m.city || null,
          gender: parseGender(m.gender),
          birthDate: parseBirthDate(m.birth_date),
          lastSeenAt: m.last_seen_at || null,
        });
      }

      const mapped: ReadyPersonItem[] = list.map((r: any) => {
        const author = String(r.author || '');
        const normAuthor = author.trim().toLowerCase();
        const isMe = normAuthor === currentAuthor.trim().toLowerCase();
        const rec = identities.get(normAuthor);
        const meta = metaMap.get(normAuthor);
        const nick = formatAuthorNick(author, rec, 'category', category);

        return {
          author,
          displayName: isMe ? `${nick} (ты)` : nick,
          avatarUrl: rec?.avatarUrl || null,
          gender: meta?.gender ?? null,
          age: calcAgeFromIso(meta?.birthDate ?? null),
          city: meta?.city ?? null,
          lastSeenAt: meta?.lastSeenAt ?? null,
          createdAt: String(r.created_at || ''),
        };
      });

      setPeople(mapped);
      setLoading(false);
    };

    setLoading(true);
    loadPeople();

    const channel = supabase
      .channel(`ready_list_${category}_${comboKey}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'branch_ready', filter: `combo_key=eq.${comboKey}` },
        (payload) => {
          const rowCategory = (payload.new as any)?.category || (payload.old as any)?.category;
          if (rowCategory && rowCategory !== category) return;
          loadPeople();
        }
      )
      .subscribe();

    return () => {
      active = false;
      supabase.removeChannel(channel);
    };
  }, [category, comboKey, currentAuthor]);

  const handleBack = () => {
    if (window.history.state?.__readyListOverlay) {
      window.history.back();
      return;
    }
    onClose();
  };

  const handleToggleMenuAction = async () => {
    setMenuOpen(false);
    await onToggleJoin();
  };

  const handleOpenPerson = (author: string) => {
    if (!author) return;
    window.dispatchEvent(new CustomEvent('app:open-profile', { detail: author }));
  };

  return (
    <div className={`chat-overlay ${themeClass}`}>
      <div className="chat-inner">
        <div className="chat-top-bar">
          <button
            type="button"
            className="chat-sq-btn"
            onClick={handleBack}
            aria-label="Назад"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
              <line x1="19" y1="12" x2="5" y2="12" />
              <polyline points="12 19 5 12 12 5" />
            </svg>
          </button>

          <div className="chat-top-title">
            Готовы к диалогу{people.length > 0 ? ` (${people.length})` : ''}
          </div>

          <div ref={menuRef} className="chat-menu-anchor">
            <button
              type="button"
              className="chat-sq-btn"
              onClick={() => setMenuOpen((v) => !v)}
              aria-label="Меню списка"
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
              <div className="chat-dropdown-menu">
                <button
                  type="button"
                  className={`chat-dropdown-item ${isJoined ? 'is-danger' : ''}`}
                  disabled={toggling}
                  onClick={handleToggleMenuAction}
                >
                  {isJoined ? (
                    <>
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                        <line x1="18" y1="6" x2="6" y2="18" />
                        <line x1="6" y1="6" x2="18" y2="18" />
                      </svg>
                      <span>{toggling ? 'Обновляем...' : 'Убрать себя'}</span>
                    </>
                  ) : (
                    <>
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                        <line x1="12" y1="5" x2="12" y2="19" />
                        <line x1="5" y1="12" x2="19" y2="12" />
                      </svg>
                      <span>{toggling ? 'Добавляем...' : 'Добавить себя'}</span>
                    </>
                  )}
                </button>
              </div>
            )}
          </div>
        </div>

        {loading ? (
          <div className="direct-rooms-frame is-empty">
            <p className="empty-text">Загружаем...</p>
          </div>
        ) : people.length === 0 ? (
          <div className="direct-rooms-frame is-empty">
            <p className="empty-text">Пока никого нет. Нажми на меню сверху, чтобы добавить себя.</p>
          </div>
        ) : (
          <div className="direct-rooms-list">
            {people.map((person) => {
              const seen = formatLastSeenLabel(person.lastSeenAt, nowMs);
              const metaParts: string[] = [getGenderEmoji(person.gender)];
              if (person.age !== null) metaParts.push(`${person.age}`);
              if (person.city) metaParts.push(person.city);
              if (seen.text !== '—') metaParts.push(seen.text);

              return (
                <div
                  key={person.author}
                  className="direct-room-card"
                  onClick={() => handleOpenPerson(person.author)}
                >
                  <div className={`direct-room-avatar ${!person.avatarUrl ? 'is-placeholder' : ''}`}>
                    {person.avatarUrl ? (
                      <img src={person.avatarUrl} alt={person.displayName} />
                    ) : (
                      <SparkArt />
                    )}
                  </div>

                  <div className="direct-room-body">
                    <div className="direct-room-row">
                      <span className="direct-room-name">{person.displayName}</span>
                    </div>

                    <div className="direct-room-row">
                      <span className="direct-room-last">{metaParts.join(' · ')}</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
