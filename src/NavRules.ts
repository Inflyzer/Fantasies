import { parseRouteFromLocation, type RouteView } from './Link';

export interface NavEntry {
  view: RouteView;
  path: string[];
  chatKey: string | null;
  profileAuthor: string | null;
  albumMode: 'grid' | 'carousel' | null;
  albumIndex: number;
  albumFromGrid: boolean;
  branchPrefix: string[];
}

export function makeFeedEntry(path: string[] = [], chatKey: string | null = null): NavEntry {
  return {
    view: 'feed',
    path,
    chatKey,
    profileAuthor: null,
    albumMode: null,
    albumIndex: 0,
    albumFromGrid: false,
    branchPrefix: [],
  };
}

export function makeProfileEntry(
  author: string | null,
  albumMode: 'grid' | 'carousel' | null = null,
  albumIndex = 0,
  albumFromGrid = false
): NavEntry {
  return {
    view: 'profile',
    path: [],
    chatKey: null,
    profileAuthor: author,
    albumMode,
    albumIndex,
    albumFromGrid,
    branchPrefix: [],
  };
}

export function buildInitialStack(): NavEntry[] {
  const init = parseRouteFromLocation();

  if (init.view === 'profile') {
    return [
      makeFeedEntry(),
      makeProfileEntry(
        init.profileAuthor,
        init.albumMode ?? null,
        init.albumIndex ?? 0,
        init.albumFromGrid ?? false
      ),
    ];
  }

  if (init.view === 'feed' && init.chatKey !== null) {
    return [makeFeedEntry(init.path, null), makeFeedEntry(init.path, init.chatKey)];
  }

  return [
    {
      view: init.view,
      path: init.path,
      chatKey: init.chatKey,
      profileAuthor: init.profileAuthor,
      albumMode: init.albumMode ?? null,
      albumIndex: init.albumIndex ?? 0,
      albumFromGrid: init.albumFromGrid ?? false,
      branchPrefix: [],
    },
  ];
}

export function popNavStack(prev: NavEntry[], me: string): NavEntry[] {
  const cur = prev[prev.length - 1];
  const below = prev[prev.length - 2];

  if (cur.view === 'profile' && cur.albumMode === 'carousel') {
    return [
      ...prev.slice(0, -1),
      { ...cur, albumMode: 'grid', albumIndex: 0, albumFromGrid: false },
    ];
  }

  if (cur.view === 'profile' && cur.albumMode === 'grid') {
    return [
      ...prev.slice(0, -1),
      { ...cur, albumMode: null, albumIndex: 0, albumFromGrid: false },
    ];
  }

  if (cur.view === 'chats' || cur.view === 'bookmarks' || cur.view === 'manage') {
    if (
      below &&
      below.view === 'profile' &&
      (below.profileAuthor || me) === me &&
      below.albumMode === null
    ) {
      return prev.slice(0, -1);
    }
    return [...prev.slice(0, -1), makeProfileEntry(me || null)];
  }

  if (cur.view === 'feed' && cur.chatKey !== null) {
    if (below && below.view === 'chats') {
      return prev.slice(0, -1);
    }
    return [...prev.slice(0, -1), makeFeedEntry(cur.path, null)];
  }

  if (cur.view === 'feed' && cur.path.length > 0 && cur.chatKey === null) {
    if (below && below.view === 'feed' && below.chatKey === null) {
      return prev.slice(0, -1);
    }
    if (below && below.view === 'bookmarks') {
      return prev.slice(0, -1);
    }
    return [makeFeedEntry()];
  }

  return prev.length > 1 ? prev.slice(0, -1) : [makeFeedEntry()];
}
