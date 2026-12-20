import React from 'react';
import { useAppSession } from './Session';
import AppHeader from './Header';
import Auth from './Auth';
const CATEGORIES = [
{
id: 'startups',
themeClass: 'theme-startups',
icon: '🏙️',
title: 'Идеи для стартапов',
subtitle: 'Бизнес, технологии и новые проекты',
},
{
id: 'travel',
themeClass: 'theme-travel',
icon: '🌅',
title: 'Путешествия и мероприятия',
subtitle: 'Маршруты, места, отдых и события',
},
{
id: 'stories',
themeClass: 'theme-stories',
icon: '📜',
title: 'Сюжеты для книг, фильмов и игр',
subtitle: 'Миры, сценарии и повороты историй',
},
{
id: 'fantasies',
themeClass: 'theme-fantasies',
icon: '🔥',
title: 'Сексуальные фантазии',
subtitle: 'Откровенные сценарии и ролевые игры',
},
];
export default function App() {
const s = useAppSession();
if (!s.authReady) {
return (
);
}
if (!s.user) {
return ;
}
return (
);
}
