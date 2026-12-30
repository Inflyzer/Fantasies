import { type CategoryId } from './Types';

export interface CategoryMeta {
  id: CategoryId;
  icon: string;
  title: string;
  subtitle: string;
  createLabel: string;
  newTitle: string;
  themeClass: string;
}

export const CATEGORIES_META: Record<CategoryId, CategoryMeta> = {
  startups: {
    id: 'startups',
    icon: '🏙️',
    title: 'Идеи для стартапов',
    subtitle: 'Бизнес, технологии и новые проекты',
    createLabel: '+ Создать идею',
    newTitle: 'Новая идея',
    themeClass: 'ptheme-startups',
  },
  travel: {
    id: 'travel',
    icon: '🌅',
    title: 'Путешествия и мероприятия',
    subtitle: 'Маршруты, места, отдых и события',
    createLabel: '+ Создать маршрут',
    newTitle: 'Новый маршрут',
    themeClass: 'ptheme-travel',
  },
  stories: {
    id: 'stories',
    icon: '📜',
    title: 'Сюжеты для книг, фильмов и игр',
    subtitle: 'Миры, сценарии и повороты историй',
    createLabel: '+ Создать сюжет',
    newTitle: 'Новый сюжет',
    themeClass: 'ptheme-stories',
  },
  fantasies: {
    id: 'fantasies',
    icon: '🔥',
    title: 'Сексуальные фантазии',
    subtitle: 'Откровенные сценарии и ролевые игры',
    createLabel: '+ Создать фантазию',
    newTitle: 'Новая фантазия',
    themeClass: 'ptheme-fantasies',
  },
};

export const CATEGORY_LIST: CategoryMeta[] = [
  CATEGORIES_META.startups,
  CATEGORIES_META.travel,
  CATEGORIES_META.stories,
  CATEGORIES_META.fantasies,
];

export function isValidCategory(val: string | null | undefined): val is CategoryId {
  return val === 'startups' || val === 'travel' || val === 'stories' || val === 'fantasies';
}
