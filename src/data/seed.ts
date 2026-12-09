import type { Activity, ComedySet, GuildEvent, Idea, Joke, Member, Notification, Post } from '../types'

const d = (daysAgo: number, h = 12) => {
  const t = new Date()
  t.setDate(t.getDate() - daysAgo)
  t.setHours(h, 0, 0, 0)
  return t.toISOString()
}
const future = (days: number, h = 19) => {
  const t = new Date()
  t.setDate(t.getDate() + days)
  t.setHours(h, 30, 0, 0)
  return t.toISOString()
}

export const SAMPLE_JOKE =
  'Работа менеджера в IT — это когда весь день договариваешься о сроках, а в итоге договариваешься с собой, что сегодня не будешь плакать.'

const joke = (j: Omit<Joke, 'history' | 'updatedAt'> & { updatedAt?: string }): Joke => ({
  ...j,
  updatedAt: j.updatedAt ?? j.createdAt,
  history: [{ version: 1, text: j.text, date: j.createdAt, note: 'Первая версия' }],
})

export const seedJokes: Joke[] = [
  joke({
    id: 'j1',
    title: 'Дейлик с Сергеем',
    text: 'У нас дейлик длится пятнадцать минут. Первые пять мы ждём Сергея. Следующие десять объясняем Сергею, что он пропустил. В итоге Сергей — самый информированный человек в компании.',
    topic: 'work',
    style: 'observe',
    status: 'tested',
    version: 3,
    rating: 5,
    createdAt: d(41),
    updatedAt: d(9),
    stageRuns: 6,
    laughs: 3,
  }),
  joke({
    id: 'j2',
    title: 'Пароль каждые 90 дней',
    text: 'Корпоративная политика требует менять пароль каждые девяносто дней. За три года мой пароль прошёл путь от «Весна2023!» до «ОтпуститеМеня2026!». Безопасники говорят, пароль надёжный. Психолог говорит, что нет.',
    topic: 'it',
    style: 'self',
    status: 'ready',
    version: 2,
    rating: 4,
    createdAt: d(30),
    updatedAt: d(4),
  }),
  joke({
    id: 'j3',
    title: 'Мама и видеосвязь',
    text: 'Научил маму пользоваться видеосвязью. Теперь она звонит каждый вечер и сорок минут показывает мне свой потолок. Я этот потолок знаю лучше, чем свой. Если что, могу сделать там ремонт по памяти.',
    topic: 'family',
    style: 'observe',
    status: 'tested',
    version: 4,
    rating: 5,
    createdAt: d(55),
    updatedAt: d(14),
    stageRuns: 9,
    laughs: 4,
  }),
  joke({
    id: 'j4',
    title: 'Нейросеть пишет шутку',
    text: 'Попросил нейросеть написать мне шутку. Она написала: вежливо, грамотно, с дисклеймером. Впервые вижу шутку, которая извиняется раньше, чем ты засмеёшься.',
    topic: 'it',
    style: 'twist',
    status: 'ready',
    version: 2,
    rating: 4,
    createdAt: d(18),
    updatedAt: d(3),
  }),
  joke({
    id: 'j5',
    title: 'Ипотека на 30 лет',
    text: 'Взял ипотеку на тридцать лет. Банк поздравил меня с покупкой квартиры. Странно поздравлять человека, который только что продал себя в рассрочку.',
    topic: 'money',
    style: 'sarcasm',
    status: 'draft',
    version: 1,
    rating: 3,
    createdAt: d(7),
  }),
  joke({
    id: 'j6',
    title: 'Самокаты',
    text: 'В Москве столько самокатов, что пешеход стал отдельным видом спорта. Каждое утро прохожу полосу препятствий, и в награду получаю не медаль, а опоздание.',
    topic: 'daily',
    style: 'observe',
    status: 'draft',
    version: 1,
    rating: 3,
    createdAt: d(5),
  }),
  joke({
    id: 'j7',
    title: 'Менеджер в IT',
    text: SAMPLE_JOKE,
    topic: 'it',
    style: 'self',
    status: 'draft',
    version: 1,
    rating: 3,
    createdAt: d(1),
  }),
  joke({
    id: 'j8',
    title: 'Отпуск и телефон',
    text: 'Отпуск в IT — это когда ты не на работе, но телефон об этом не знает.',
    topic: 'work',
    style: 'observe',
    status: 'backlog',
    version: 1,
    rating: 2,
    createdAt: d(2),
  }),
  joke({
    id: 'j9',
    title: 'Созвон без камеры',
    text: 'На созвонах все с выключенной камерой. Два года работаю с коллегой и знаю его только как кружок с буквой «А». Если встречу на улице, поздороваюсь с любым человеком на «А».',
    topic: 'work',
    style: 'absurd',
    status: 'tested',
    version: 2,
    rating: 4,
    createdAt: d(26),
    updatedAt: d(11),
    stageRuns: 3,
    laughs: 2,
  }),
]

export const seedIdeas: Idea[] = [
  { id: 'i1', text: 'Курсы «войти в IT»', angle: 'Перевернуть рекламное обещание', topic: 'it', createdAt: d(3) },
  { id: 'i2', text: 'Релиз в пятницу', angle: 'Спортивная метафора', topic: 'it', createdAt: d(3) },
  { id: 'i3', text: 'Голосовые сообщения', angle: 'Сравнение с медиаформатом', topic: 'daily', createdAt: d(4) },
  { id: 'i4', text: 'Корпоратив', angle: 'Смена ролей: кто кем становится', topic: 'work', createdAt: d(6) },
  { id: 'i5', text: 'Умная колонка и мама', angle: 'Технологии против семьи', topic: 'family', createdAt: d(10) },
]

export const seedSets: ComedySet[] = [
  {
    id: 's1',
    title: 'Офисный сет на новогодний корпоратив',
    duration: 5,
    topic: 'Работа и IT',
    audience: 'corporate',
    createdAt: d(6),
    items: [
      { jokeId: 'j9', section: 'opening' },
      { jokeId: 'j1', section: 'main' },
      { jokeId: 'j2', section: 'main' },
      { jokeId: 'j4', section: 'main' },
      { jokeId: 'j5', section: 'main' },
      { jokeId: 'j8', section: 'main' },
      { jokeId: 'j3', section: 'closing' },
    ],
  },
]

export const seedPosts: Post[] = [
  {
    id: 'p1',
    author: 'Аня Ветрова',
    role: 'Аналитик · 8 мес. на сцене',
    avatar: '#7C3AED',
    title: 'Джира как отношения',
    text: 'Мои отношения как задача в Джире: висит в статусе «В работе» третий год, и никто не помнит, кто её создал.',
    topic: 'relations',
    likes: 34,
    liked: false,
    createdAt: d(0, 10),
    ask: 'Не слишком ли «айтишно» для широкой аудитории?',
    comments: [
      { id: 'c1', author: 'Миша Котов', text: 'Панч сильный. На широкой публике замени «Джиру» на «задачу на работе» — потеряешь мало, поймут все.', createdAt: d(0, 11) },
      { id: 'c2', author: 'Лена Ш.', text: 'Добивка: «Вчера её переоценили. Теперь это эпик».', createdAt: d(0, 12) },
    ],
  },
  {
    id: 'p2',
    author: 'Миша Котов',
    role: 'DevOps · ведущий открытых микрофонов',
    avatar: '#0EA5E9',
    title: 'Деплой в пятницу',
    text: 'Деплоить в пятницу вечером — это как сделать предложение на первом свидании. Технически возможно, но выходные ты проведёшь, объясняясь.',
    topic: 'it',
    likes: 51,
    liked: true,
    createdAt: d(1, 18),
    ask: 'Работает ли сравнение? Есть сильнее?',
    comments: [
      { id: 'c3', author: 'Дима Ларин', text: '«Объясняясь» — отличное последнее слово. Я бы сократил «технически возможно» до «можно».', createdAt: d(1, 19) },
    ],
  },
  {
    id: 'p3',
    author: 'Лена Шумская',
    role: 'Продакт · пишет третий месяц',
    avatar: '#F59E0B',
    title: 'Бабушка и подписки',
    text: 'Бабушка узнала про подписки и теперь платит за три онлайн-кинотеатра, чтобы смотреть один и тот же сериал, который идёт по телевизору.',
    topic: 'family',
    likes: 19,
    liked: false,
    createdAt: d(2, 14),
    ask: 'Чувствую, что панча нет. Помогите найти.',
    comments: [
      { id: 'c4', author: 'Редактор STANDUP LAB', text: 'Сейчас шутка заканчивается констатацией. Попробуйте поворот: «...а когда я предложил отписаться, она сказала: „А вдруг там серия другая“».', createdAt: d(2, 15) },
      { id: 'c5', author: 'Аня Ветрова', text: 'Я бы слушала это пять минут, тема живая!', createdAt: d(2, 16) },
    ],
  },
  {
    id: 'p4',
    author: 'Олег Рябов',
    role: 'Тимлид · 3 года на сцене',
    avatar: '#10B981',
    title: 'Совет: записывайте каждый сет',
    text: 'Пишите каждое выступление на диктофон. Смех — единственная честная метрика. Вы помните, где смеялись, а запись помнит, где было тихо.',
    topic: 'free',
    likes: 77,
    liked: false,
    createdAt: d(4, 9),
    ask: 'Делитесь своими лайфхаками в комментариях',
    comments: [
      { id: 'c6', author: 'Миша Котов', text: 'Плюс: считайте LPM — смехов в минуту. Ниже четырёх на клубе — переписывать.', createdAt: d(4, 10) },
    ],
  },
]

// Мероприятия гильдии: занятия курса раз в неделю, открытые микрофоны, итоговые концерты
export const seedEvents: GuildEvent[] = [
  { id: 'e1', title: 'Занятие курса: паузы и подача', kind: 'class', date: future(2, 19), place: 'Офис MWS, переговорная «Большой зал»', slots: 0, going: ['me', 'u1', 'u3', 'u5', 'u6', 'u8'], attendees: [], performers: [] },
  { id: 'e2', title: 'Открытый микрофон гильдии', kind: 'openmic', date: future(5), place: 'Офис MWS, лаунж 3 этажа', slots: 12, going: ['u1', 'u2', 'u4', 'u7'], attendees: [], performers: [] },
  { id: 'e3', title: 'Разгоны: читаем новый материал', kind: 'class', date: future(9, 13), place: 'Онлайн, обеденный перерыв', slots: 15, going: ['u3', 'u5'], attendees: [], performers: [] },
  { id: 'e4', title: 'Итоговый концерт второго сезона', kind: 'concert', date: future(16, 18), place: 'Атриум, 2 этаж', slots: 10, going: ['u1', 'u2', 'u4', 'u6', 'u7', 'u8'], attendees: [], performers: [] },
  { id: 'e0', title: 'Занятие курса: структура шутки', kind: 'class', date: future(-5, 19), place: 'Офис MWS, переговорная «Большой зал»', slots: 0, going: ['me', 'u1', 'u2', 'u3', 'u4', 'u5', 'u6', 'u8'], attendees: ['me', 'u1', 'u2', 'u3', 'u5', 'u6', 'u8'], performers: [] },
  { id: 'e-1', title: 'Открытый микрофон гильдии', kind: 'openmic', date: future(-12), place: 'Офис MWS, лаунж 3 этажа', slots: 12, going: ['me', 'u1', 'u2', 'u4', 'u5', 'u7', 'u8'], attendees: ['me', 'u1', 'u2', 'u4', 'u5', 'u7'], performers: ['me', 'u1', 'u2', 'u4', 'u7'] },
  { id: 'e-2', title: 'Открытый микрофон гильдии', kind: 'openmic', date: future(-19), place: 'Офис MWS, лаунж 3 этажа', slots: 12, going: ['u2', 'u3', 'u4', 'u5', 'u7'], attendees: ['u2', 'u3', 'u4', 'u5', 'u7'], performers: ['u2', 'u3', 'u4', 'u5'] },
]

// Участники гильдии (вымышленные). Посещения и выступления считаются из мероприятий выше
export const ME = 'me'
export const seedMembers: Member[] = [
  { id: 'me', name: 'Дима Ларин', job: 'Менеджер проектов', level: 'Второй сезон курса', likes: 38, comments: 9 },
  { id: 'u1', name: 'Аня Ветрова', job: 'Аналитик', level: 'Второй сезон курса', likes: 52, comments: 11 },
  { id: 'u2', name: 'Миша Котов', job: 'DevOps-инженер', level: 'Ведущий открытых микрофонов', likes: 44, comments: 23, admin: true },
  { id: 'u3', name: 'Лена Шумская', job: 'Продакт-менеджер', level: 'Первый сезон курса', likes: 21, comments: 6 },
  { id: 'u4', name: 'Олег Рябов', job: 'Тимлид', level: 'Выпускник курса', likes: 39, comments: 17 },
  { id: 'u5', name: 'Катя Орлова', job: 'HR-партнёр', level: 'Первый сезон курса', likes: 18, comments: 14 },
  { id: 'u6', name: 'Паша Гусев', job: 'Разработчик', level: 'Первый сезон курса', likes: 12, comments: 3 },
  { id: 'u7', name: 'Тимур Алиев', job: 'Архитектор решений', level: 'Выпускник курса', likes: 27, comments: 5 },
  { id: 'u8', name: 'Вера Ким', job: 'Дизайнер', level: 'Первый сезон курса', likes: 9, comments: 8 },
  ...guildCrowd(),
]

// Остальная гильдия для демо: чтобы поиск и списки админа проверялись на десятках людей
function guildCrowd(): Member[] {
  const names = [
    'Артём Соколов', 'Ирина Белова', 'Глеб Морозов', 'Ксения Лебедева', 'Денис Волков', 'Алина Зайцева', 'Роман Павлов', 'Юлия Семёнова',
    'Игорь Голубев', 'Марина Виноградова', 'Степан Богданов', 'Полина Воробьёва', 'Антон Фёдоров', 'Дарья Михайлова', 'Кирилл Беляев', 'Ольга Тарасова',
    'Максим Комаров', 'Софья Киселёва', 'Никита Макаров', 'Елена Андреева', 'Сергей Ковалёв', 'Анна Ильина', 'Владимир Гусейнов', 'Татьяна Титова',
    'Илья Кузьмин', 'Валерия Кудрявцева', 'Егор Баранов', 'Наталья Куликова', 'Фёдор Алексеев', 'Милана Степанова',
  ]
  const jobs = ['Аналитик данных', 'Разработчик', 'Тестировщик', 'Продакт-менеджер', 'Юрист', 'Бухгалтер', 'Маркетолог', 'Инженер поддержки', 'Дизайнер', 'Рекрутер']
  const levels = ['Первый сезон курса', 'Второй сезон курса', 'Слушатель', 'Выпускник курса']
  return names.map((name, i) => ({ id: `g${i + 1}`, name, job: jobs[i % jobs.length], level: levels[(i * 7) % levels.length], likes: (i * 13) % 17, comments: (i * 5) % 7 }))
}

export const tips = [
  { title: 'Панч — в последнем слове', text: 'Слово, которое вызывает смех, ставьте в самый конец фразы. Всё, что после него, гасит реакцию.' },
  { title: 'Режьте сетап', text: 'Каждое слово сетапа — это время без смеха. Если без слова шутка понятна, его нужно убрать.' },
  { title: 'Правило трёх', text: 'Два пункта задают шаблон, третий его ломает. Самая надёжная структура для неожиданности.' },
  { title: 'Теги', text: 'После панча добавьте 1–2 добивки на той же логике. Зал уже смеётся, и ему проще засмеяться снова.' },
  { title: 'Коллбэк в финал', text: 'Верните в последней шутке образ из начала. Зал любит узнавать «своих».' },
]

export const seedActivities: Activity[] = [
  { id: 'a1', kind: 'doctor', text: 'Разобрали шутку «Менеджер в IT» в Докторе шуток', at: d(0, 11) },
  { id: 'a2', kind: 'set', text: 'Собрали сет «Офисный сет на новогодний корпоратив»', at: d(1, 17) },
  { id: 'a3', kind: 'library', text: 'Шутка «Мама и видеосвязь» → статус «Проверена на сцене»', at: d(2, 21) },
  { id: 'a4', kind: 'idea', text: 'Сгенерировали 5 идей на тему «IT»', at: d(3, 15) },
  { id: 'a5', kind: 'community', text: 'Разобрали шутку Миши Котова', at: d(4, 19) },
]

export const seedNotifications: Notification[] = [
  { id: 'n1', text: 'Миша Котов ответил на ваш комментарий', at: d(0, 12), read: false },
  { id: 'n2', text: 'Послезавтра занятие курса: паузы и подача', at: d(0, 9), read: false },
  { id: 'n3', text: 'Открыта запись на открытый микрофон гильдии', at: d(1, 10), read: true },
]

export const popularTopics = [
  { name: 'Созвоны и дейлики', count: 42, trend: '+18%' },
  { name: 'Нейросети', count: 37, trend: '+31%' },
  { name: 'Ипотека и аренда', count: 25, trend: '+6%' },
  { name: 'Родители и технологии', count: 21, trend: '+12%' },
  { name: 'Новогодние корпоративы', count: 19, trend: '+44%' },
]
