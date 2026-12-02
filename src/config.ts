import type { Audience, HumorStyle, JokeStatus, SetSection, Topic } from './types'

// Название сообщества и профиль. Поменяйте под свою гильдию.
export const COMMUNITY = {
  name: 'Стендап-гильдия MWS',
  short: 'Гильдия',
  members: 148,
}

export const PROFILE = {
  name: 'Дима Ларин',
  handle: '@larin',
  level: 'Открытый микрофон · 1,5 года на сцене',
}

export const TOPICS: Record<Topic, string> = {
  relations: 'Отношения',
  family: 'Семья',
  work: 'Работа',
  it: 'IT',
  money: 'Деньги',
  daily: 'Повседневная жизнь',
  travel: 'Путешествия',
  society: 'Общество',
  free: 'Свободная тема',
}

export const STYLES: Record<HumorStyle, string> = {
  absurd: 'Абсурд',
  self: 'Самоирония',
  observe: 'Наблюдение',
  sarcasm: 'Сарказм',
  dark: 'Чёрный юмор',
  twist: 'Неожиданный поворот',
}

export const STATUSES: Record<JokeStatus, string> = {
  idea: 'Идея',
  draft: 'В работе',
  ready: 'Готова',
  tested: 'Проверена на сцене',
}

export const AUDIENCES: Record<Audience, string> = {
  openmic: 'Открытый микрофон',
  corporate: 'Корпоратив',
  young: 'Молодая аудитория',
  wide: 'Широкая аудитория',
  experts: 'Опытные любители стендапа',
}

export const SECTIONS: Record<SetSection, string> = {
  opening: 'Вступление',
  main: 'Основная часть',
  closing: 'Финал',
}

export const DEFAULT_AI = {
  baseUrl: 'https://api.openai.com/v1',
  model: 'gpt-4o-mini',
}
