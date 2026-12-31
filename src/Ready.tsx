import React, { useCallback, useEffect, useState } from 'react';
import { type CategoryId, type UserGender } from './Types';
import { supabase } from './Client';
import { CATEGORIES_META } from './Catalog';
import { useHistoryGuard } from './History';
import { useOutsideDismiss } from './Dismiss';
import { formatAuthorNick, type UserIdentityRecord } from './Identity';
import { VALID_PROFILE_THEMES, parseProfileNick } from './Nicks';
import { parseGender, parseBirthDate, parseThemeId } from './Profiledata';
import { calcAgeFromIso, formatLastSeenLabel, getGenderEmoji } from './Usermeta';
import { readCache, writeCache } from './Cache';
import { SparkArt } from './Arts';

interface ReadyMemberItem {
  author: string;
  createdAt: string;
  displayNick: string;
  avatarUrl: string | null;
  city: string | null;
  gender: UserGender | null;
  age: number | null;
  lastSeenAt: string | null;
}

interface Props {
  category: CategoryId;
  path: string[];
  comboKey: string;
  currentAuthor: string;
  isReady: boolean;
  readyToggling: boolean;
  onToggleReady: () => Promise<boolean> | boolean;
  onClose: () => void;
}

function extractNickFromRow(row: any): string | null {
  const direct = parseProfileNick(row?.nick);
  if (direct) return direct;
  const nicks = row?.nicks;
  if (nicks && typeof nicks === 'object' && !Array.isArray(nicks)) {
    const theme = parseThemeId(row?.profile_theme) || 'malachite';
    const fromTheme = parseProfileNick(nicks[theme]) || parseProfileNick(nicks.malachite);
    if (fromTheme) return fromTheme;
    for (const key of VALID_PROFILE_THEMES) {
      const candidate = parseProfileNick(nicks[key]);
      if (candidate) return candidate;
    }
  }
  return null;
}

const BackIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
    <line x1="19" y1="12" x2="5" y2="12" />
    <polyline points="12 19 5 12 12 5" />
  </svg>
);

const ListIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
    <line x1="8" y1="6" x2="21" y2="6" />
    <line x1="8" y1="12" x2="21" y2="12" />
    <line x1="8" y1="18" x2="21" y2="18" />
    <circle cx="4" cy="6" r="1" fill="currentColor" stroke="none" />
    <circle cx="4" cy="12" r="1" fill="currentColor" stroke="none" />
    <circle cx="4" cy="18" r="1" fill="currentColor" stroke="none" />
  </svg>
);

const UserPlusIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
    <path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
    <circle cx="8.5" cy="7" r="4" />
    <line x1="20" y1="8" x2="20" y2="14" />
    <line x1="17" y1="11" x2="23" y2="11" />
  </svg>
);

const UserMinusIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
    <path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
    <circle cx="8.5" cy="7" r="4" />
    <line x1="17" y1="11" x2="23" y2="11" />
  </svg>
);

export default function ReadyScreen({
  category,
  path,
  comboKey,
  currentAuthor,
  isReady,
  readyToggling,
  onToggleReady,
  onClose,
}: Props) {
  const cacheKey = `ready_members::${category}::${comboKey}`;
  const [members, setMembers] = useState<ReadyMemberItem[]>(
    () => readCache<ReadyMemberItem[]>(cacheKey) || []
  );
  const [loading, setLoading] = useState(() => readCache<ReadyMemberItem[]>(cacheKey) === null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [nowMs, setNowMs] = useState(() => Date.now());

  const menuRef = useOutsideDismiss(menuOpen, () => setMenuOpen(false));
  const catMeta = CATEGORIES_META[category];
  const themeClass = catMeta.themeClass;
  const pills = path.length > 0 ? path : [`${catMeta.icon} ${catMeta.title}`];

  useHistoryGuard(true, '__readyDialogScreen', () => {
    onClose();
    return true;
  });

  const handleBack = () => {
    if (window.history.state?.__readyDialogScreen) {
      window.history.back();
      return;
    }
    onClose();
  };

  useEffect(() => {
    const timer = window.setInterval(() => setNowMs(Date.now()), 30000);
    return () => window.clearInterval(timer);
  }, []);

  const loadMembers = useCallback(async () => {
    if (!comboKey) {
      setMembers([]);
      setLoading(false);
      return;
    }

    const { data: rows } = await supabase
      .from('branch_ready')
      .select('author, created_at')
      .eq('category', category)
      .eq('combo_key', comboKey)
      .order('created_at', { ascending: false });

    const list = rows || [];
    if (list.length === 0) {
      setMembers([]);
      writeCache(cacheKey, []);
      setLoading(false);
      return;
    }

    const authors = Array.from(new Set(list.map((r: any) => String(r.author || '')).filter(Boolean)));

    const { data: profiles } = await supabase
      .from('user_avatars')
      .select('author, url, city, gender, birth_date, last_seen_at, nick, nicks, profile_theme')
      .in('author', authors);

    const profileMap = new Map<string, any>();
    for (const p of profiles || []) {
      if (p.author) profileMap.set(String(p.author).toLowerCase(), p);
    }

    const mapped: ReadyMemberItem[] = list.map((row: any) => {
      const author = String(row.author || '');
      const prof = profileMap.get(author.toLowerCase());

      const identity: UserIdentityRecord | null = prof
        ? {
            author,
            avatarUrl: prof.url || null,
            nick: extractNickFromRow(prof),
            ownerTheme: parseThemeId(prof.profile_theme) || 'malachite',
          }
        : null;

      const birthIso = parseBirthDate(prof?.birth_date);

      return {
        author,
        createdAt: String(row.created_at || ''),
        displayNick: formatAuthorNick(author, identity),
        avatarUrl: prof?.url || null,
        city: prof?.city ? String(prof.city) : null,
        gender: parseGender(prof?.gender),
        age: calcAgeFromIso(birthIso),
        lastSeenAt: prof?.last_seen_at ? String(prof.last_seen_at) : null,
      };
    });

    setMembers(mapped);
    writeCache(cacheKey, mapped);
    setLoading(false);
  }, [category, comboKey, cacheKey]);

  useEffect(() => {
    const cached = readCache<ReadyMemberItem[]>(cacheKey);
    if (cached) {
      setMembers(cached);
      setLoading(false);
    } else {
      setLoading(true);
    }
    loadMembers();

    const channel = supabase
      .channel(`ready_screen_${category}_${comboKey}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'branch_ready', filter: `combo_key=eq.${comboKey}` },
        (payload) => {
          const rowCategory = (payload.new as any)?.category || (payload.old as any)?.category;
          if (rowCategory && rowCategory !== category) return;
          loadMembers();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [category, comboKey, cacheKey, loadMembers]);

  const handleMenuToggleSelf = async () => {
    if (readyToggling) return;
    setMenuOpen(false);
    const ok = await onToggleReady();
    if (ok) {
      await loadMembers();
    }
  };

  const handleOpenProfile = (author: string) => {
    if (!author) return;
    setMenuOpen(false);
    window.dispatchEvent(new CustomEvent('app:open-profile', { detail: author }));
  };

  return (
    <div className={`chat-overlay ${themeClass}`}>
      <div className="chat-inner">
        <div className="breadcrumbs breadcrumbs-pills chat-crumbs-strip">
          <div className="crumb-pills-list">
            {pills.map((step, idx) => (
              <span key={idx} className="crumb-subpill">
                {step}
              </span>
            ))}
          </div>
        </div>

        <div className="chat-top-bar">
          <button
            type="button"
            className="chat-sq-btn"
            onClick={handleBack}
            aria-label="Назад"
          >
            <BackIcon />
          </button>

          <div className="chat-top-title">
            <span>Готовы к диалогу ({members.length})</span>
          </div>

          <div ref={menuRef} className="chat-menu-anchor">
            <button
              type="button"
              className="chat-sq-btn"
              onClick={() => setMenuOpen((v) => !v)}
              aria-label="Меню списка"
            >
              <ListIcon />
            </button>

            {menuOpen && (
              <div className="chat-dropdown-menu">
                <button
                  type="button"
                  className={`chat-dropdown-item ${isReady ? 'is-danger' : ''}`}
                  disabled={readyToggling}
                  onMouseDown={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    handleMenuToggleSelf();
                  }}
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    handleMenuToggleSelf();
                  }}
                >
                  {isReady ? <UserMinusIcon /> : <UserPlusIcon />}
                  <span>
                    {readyToggling
                      ? 'Сохраняем...'
                      : isReady
                      ? 'Убрать себя'
                      : 'Добавить себя'}
                  </span>
                </button>
              </div>
            )}
          </div>
        </div>

        {loading ? (
          <div className="direct-rooms-frame is-empty">
            <p className="empty-text">Загрузка...</p>
          </div>
        ) : members.length === 0 ? (
          <div className="direct-rooms-frame is-empty">
            <p className="empty-text">Пока никого нет. Добавь себя первым через меню сверху!</p>
          </div>
        ) : (
          <div className="direct-rooms-list" style={{ overflowY: 'auto' }}>
            {members.map((m) => {
              const isMe = m.author.toLowerCase() === currentAuthor.toLowerCase();
              const seen = formatLastSeenLabel(m.lastSeenAt, nowMs);
              const metaParts: string[] = [getGenderEmoji(m.gender)];
              if (m.age !== null) metaParts.push(`${m.age} лет`);
              if (m.city) metaParts.push(m.city);

              return (
                <div
                  key={m.author}
                  className="direct-room-card"
                  onClick={() => handleOpenProfile(m.author)}
                >
                  <div className={`direct-room-avatar ${!m.avatarUrl ? 'is-placeholder' : ''}`}>
                    {m.avatarUrl ? (
                      <img src={m.avatarUrl} alt={m.displayNick} />
                    ) : (
                      <SparkArt />
                    )}
                  </div>

                  <div className="direct-room-body">
                    <div className="direct-room-row">
                      <span className="direct-room-name">
                        {m.displayNick}
                        {isMe ? ' (ты)' : ''}
                      </span>
                      {seen.text !== '—' && (
                        <span
                          className={`profile-seen-pill ${seen.isOnline ? 'is-online' : ''}`}
                          style={{ width: 'auto', minWidth: 'unset', padding: '0 8px', height: 22, fontSize: 11 }}
                        >
                          {seen.text}
                        </span>
                      )}
                    </div>

                    <div className="direct-room-row">
                      <span className="direct-room-last">{metaParts.join(' • ')}</span>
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
