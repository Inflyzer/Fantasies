import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { supabase } from './Db';
import { unpackFloors } from './Tree';
import { cleanupOrphanChats } from './Clean';
import { parseInitialShareParams } from './Link';
import Auth from './Auth';
import Manage, { type Fantasy } from './Edit';
import Feed from './Feed';
import MyChats from './Rooms';
import Bookmarks from './Bookmarks';

type ViewMode = 'feed' | 'create' | 'manage' | 'chats' | 'bookmarks';

export default function App() {
  const [shareInit] = useState(() => parseInitialShareParams());

  const [user, setUser] = useState<any>(null);
  const [authReady, setAuthReady] = useState(false);
  const [fantasies, setFantasies] = useState<Fantasy[]>([]);
  const [loadingFantasies, setLoadingFantasies] = useState(true);
  const [loadError, setLoadError] = useState('');

  const [path, setPath] = useState<string[]>(shareInit.initialPath);
  const [sharedChatKey, setSharedChatKey] = useState<string | null>(shareInit.initialChatKey);
  const [branchPrefix, setBranchPrefix] = useState<string[]>([]);
  const [view, setView] = useState<ViewMode>('feed');
  const [menuOpen, setMenuOpen] = useState(false);
  const [totalUnread, setTotalUnread] = useState(0);
  const menuRef = useRef<HTMLDivElement>(null);

  const loadFantasies = useCallback(async (runChatCleanup = false) => {
    setLoadingFantasies(true);
    setLoadError('');
    try {
      const { data, error } = await supabase
        .from('chains')
        .select('id, author, steps')
        .order('created_at', { ascending: false });

      if (error) setLoadError(error.message);
      else if (data) {
        const parsed = data.map((row: any) => ({
          id: row.id,
          author: row.author || '',
          steps: unpackFloors(row.steps),
        }));
        setFantasies(parsed);
        if (runChatCleanup) await cleanupOrphanChats(parsed);
      }
    } catch (err: any) {
      setLoadError(err?.message || 'Ошибка сети при загрузке');
    } finally {
      setLoadingFantasies(false);
    }
  }, []);

  useEffect(() => {
    supabase.auth
      .getSession()
      .then(({ data }) => {
        setUser(data.session?.user ?? null);
        setAuthReady(true);
      })
      .catch(() => setAuthReady(true));

    const { data } = supabase.auth.onAuthStateChange((_e, s) => {
      setUser((prev: any) => (prev?.id === s?.user?.id ? prev : s?.user ?? null));
    });
    return () => data.subscription.unsubscribe();
  }, []);

  // Загружаем данные только ПОСЛЕ того, как подтверждён вход пользователя
  useEffect(() => {
    if (!authReady || !user) return;
    loadFantasies();
  }, [authReady, user, loadFantasies]);

  useEffect(() => {
    if (!menuOpen) return;
    const handleOutsideClick = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenuOpen(false);
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, [menuOpen]);

  const currentAuthor = user?.email?.split('@')[0] || '';
  const displayName = user?.user_metadata?.display_name || currentAuthor;

  const refreshTotalUnread = useCallback(async () => {
    if (!displayName) {
      setTotalUnread(0);
      return;
    }

    const { data: subs } = await supabase
      .from('chat_subs')
      .select('combo_key, last_read_at')
      .eq('author', displayName)
      .neq('combo_key', '__GLOBAL__');

    if (!subs || subs.length === 0) {
      setTotalUnread(0);
      return;
    }

    const readMap = new Map<string, number>();
    const keys: string[] = [];
    for (const s of subs as any[]) {
      const k = String(s.combo_key);
      keys.push(k);
      readMap.set(k, s.last_read_at ? new Date(s.last_read_at).getTime() : 0);
    }

    const { data: msgs } = await supabase
      .from('branch_messages')
      .select('combo_key, author, created_at')
      .in('combo_key', keys)
      .neq('author', displayName);

    let count = 0;
    for (const m of msgs || []) {
      const lastRead = readMap.get(String(m.combo_key)) ?? 0;
      if (new Date(m.created_at).getTime() > lastRead) {
        count += 1;
      }
    }
    setTotalUnread(count);
  }, [displayName]);

  useEffect(() => {
    if (!displayName) return;
    refreshTotalUnread();

    const channel = supabase
      .channel(`unread_global_${displayName}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'branch_messages' }, () => {
        refreshTotalUnread();
      })
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'chat_subs', filter: `author=eq.${displayName}` },
        () => {
          refreshTotalUnread();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [displayName, refreshTotalUnread]);

  const myFantasies = useMemo(
    () => fantasies.filter((item) => item.author === currentAuthor),
    [fantasies, currentAuthor]
  );

  const goTo = (nextView: ViewMode, reload = false) => {
    setView(nextView);
    setPath([]);
    setSharedChatKey(null);
    setBranchPrefix([]);
    setMenuOpen(false);
    refreshTotalUnread();
    if (reload) loadFantasies(true);
  };

  const handleOpenBookmarkPath = (words: string[]) => {
    setView('feed');
    setSharedChatKey(null);
    setBranchPrefix([]);
    setPath(words);
    setMenuOpen(false);
  };

  const handleFantasyDeleted = async (id: string) => {
    const nextList = fantasies.filter((item) => item.id !== id);
    setFantasies(nextList);
    await cleanupOrphanChats(nextList);
  };

  const handleContinueBranch = () => {
    setBranchPrefix([...path]);
    setView('create');
    setMenuOpen(false);
  };

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    setFantasies([]);
    setLoadError('');
    goTo('feed');
  };

  const handleDeleteAccount = async () => {
    setMenuOpen(false);
    if (!confirm('Точно удалить аккаунт и все свои фантазии навсегда?')) return;

    const remaining = fantasies.filter((item) => item.author !== currentAuthor);
    await cleanupOrphanChats(remaining);

    const { error } = await supabase.rpc('delete_user');
    if (error) alert('Ошибка удаления: ' + error.message);
    else await handleSignOut();
  };

  if (!authReady) return <div className="page"><p className="empty-text">Загрузка...</p></div>;
  if (!user) return <Auth />;

  return (
    <div className="page page-app">
      <div className="header" ref={menuRef}>
        <div className="profile-trigger" onClick={() => setMenuOpen((prev) => !prev)}>
          <div className="avatar-wrap">
            <div className="avatar">{displayName[0]?.toUpperCase()}</div>
            {totalUnread > 0 && <span className="avatar-unread-dot" />}
          </div>
          <b className="profile-name">{displayName}</b>
          <span className="profile-arrow">{menuOpen ? '▲' : '▼'}</span>
        </div>

        {view !== 'feed' && (
          <button className="btn-ghost" onClick={() => goTo('feed')}>
            В меню
          </button>
        )}

        {menuOpen && (
          <div className="dropdown-menu">
            <button className="btn-pink menu-btn-primary" onClick={() => goTo('create')}>
              + Создать фантазию
            </button>
            <button className="btn-ghost menu-btn" onClick={() => goTo('manage')}>
              Мои фантазии ({myFantasies.length})
            </button>
            <button className="btn-ghost menu-btn" onClick={() => goTo('bookmarks')}>
              Мои закладки
            </button>
            <button className="btn-ghost menu-btn menu-btn-chats" onClick={() => goTo('chats')}>
              <span>Мои чаты</span>
              {totalUnread > 0 && <span className="unread-pill">+{totalUnread}</span>}
            </button>
            <div className="menu-divider" />
            <button className="btn-ghost menu-btn" onClick={handleSignOut}>
              Выйти из аккаунта
            </button>
            <button className="btn-ghost menu-btn menu-btn-danger" onClick={handleDeleteAccount}>
              Удалить аккаунт
            </button>
          </div>
        )}
      </div>

      {view === 'chats' ? (
        <MyChats
          currentAuthor={displayName}
          fantasies={fantasies}
          onUnreadChanged={refreshTotalUnread}
          onGoHome={() => goTo('feed')}
        />
      ) : view === 'bookmarks' ? (
        <Bookmarks currentAuthor={displayName} fantasies={fantasies} onOpenPath={handleOpenBookmarkPath} />
      ) : view !== 'feed' ? (
        <Manage
          mode={view}
          currentAuthor={currentAuthor}
          allFantasies={fantasies}
          myFantasies={myFantasies}
          prefixPath={branchPrefix}
          onDone={(stayInManage) => goTo(stayInManage ? 'manage' : 'feed', true)}
          onDeleted={handleFantasyDeleted}
        />
      ) : (
        <Feed
          fantasies={fantasies}
          currentAuthor={displayName}
          loading={loadingFantasies}
          error={loadError}
          path={path}
          sharedChatKey={sharedChatKey}
          onUnreadChanged={refreshTotalUnread}
          onCloseSharedChat={() => {
            setSharedChatKey(null);
            refreshTotalUnread();
          }}
          onPathChange={(nextPath) => {
            setSharedChatKey(null);
            setPath(nextPath);
          }}
          onRetry={() => loadFantasies()}
          onContinueBranch={handleContinueBranch}
        />
      )}
    </div>
  );
          }
