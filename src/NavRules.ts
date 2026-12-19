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

// Сразу строим минимальный правильный стек при старте или прямой ссылке
export function buildInitialStack(): NavEntry[] {
  const init = parseRouteFromLocation();

  if (init.view === 'profile') {
    const base: NavEntry[] = [makeFeedEntry(), makeProfileEntry(init.profileAuthor, null)];
    if (init.albumMode === 'grid') {
      base.push(makeProfileEntry(init.profileAuthor, 'grid', 0, false));
    } else if (init.albumMode === 'carousel') {
      base.push(makeProfileEntry(init.profileAuthor, 'grid', 0, false));
      base.push(
        makeProfileEntry(
          init.profileAuthor,
          'carousel',
          init.albumIndex ?? 0,
          init.albumFromGrid ?? false
        )
      );
    }
    return base;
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
      albumMode: null,
      albumIndex: 0,
      albumFromGrid: false,
      branchPrefix: [],
    },
  ];
}

export function popNavStack(prev: NavEntry[], me: string): NavEntry[] {
  if (prev.length > 1) {
    return prev.slice(0, -1);
  }
  const cur = prev[0];
  if (cur.view === 'chats' || cur.view === 'bookmarks' || cur.view === 'manage') {
    return [makeProfileEntry(me || null)];
  }
  return [makeFeedEntry()];
}
