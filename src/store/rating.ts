import { useMemo } from 'react'
import { useStore } from './store'
import type { Member } from '../types'

// Очки за месяц. Правило простое и видно всем: так рейтинг поощряет
// не только смешные шутки, но и помощь другим и выход на сцену.
export const POINTS = { like: 1, comment: 2, performance: 5, visit: 3 } as const
export const POINTS_RULE = 'Лайк на вашу шутку 1 очко, разбор чужой шутки 2, занятие или мероприятие 3, выступление 5'
export const PRIZE = 'Первое место месяца получает подарок от гильдии и слот хедлайнера на открытом микрофоне'

export interface Score {
  member: Member
  likes: number
  comments: number
  performances: number
  visits: number
  points: number
  place: number
}

export function useRating(): Score[] {
  const { members, posts, events } = useStore()
  return useMemo(() => {
    const now = Date.now()
    const scores = members.map((m) => {
      const likes = m.likes + posts.filter((p) => p.author === m.name).reduce((s, p) => s + p.likes, 0)
      const comments = m.comments + posts.reduce((s, p) => s + p.comments.filter((c) => c.author === m.name).length, 0)
      const visits = events.filter((e) => new Date(e.date).getTime() < now && e.attendees.includes(m.id)).length
      const points = likes * POINTS.like + comments * POINTS.comment + m.performances * POINTS.performance + visits * POINTS.visit
      return { member: m, likes, comments, performances: m.performances, visits, points, place: 0 }
    })
    scores.sort((a, b) => b.points - a.points)
    scores.forEach((s, i) => (s.place = i + 1))
    return scores
  }, [members, posts, events])
}
