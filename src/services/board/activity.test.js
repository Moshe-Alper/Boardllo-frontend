import { describe, it, expect } from 'vitest'

import { getActivityParts, getActivityText, getTaskActivities, formatActivityTime } from './activity'

const dana = { _id: 'u1', fullname: 'Dana' }
const omer = { _id: 'u2', fullname: 'Omer' }
const task = { id: 't1', title: 'Fix login' }
const todo = { id: 'g1', title: 'To do' }
const done = { id: 'g2', title: 'Done' }

describe('getActivityText', () => {
  it('writes sentences for board, list and card changes', () => {
    expect(getActivityText({ type: 'board-create', by: dana })).toBe('Dana created this board')
    expect(getActivityText({ type: 'group-add', by: dana, group: todo })).toBe('Dana added list To do')
    expect(getActivityText({ type: 'task-move', by: dana, task, group: todo, toGroup: done }))
      .toBe('Dana moved Fix login from To do to Done')
    expect(getActivityText({ type: 'group-remove', by: dana, group: todo, taskCount: 2 }))
      .toBe('Dana deleted list To do and its 2 cards')
  })

  it('tells joining a card apart from adding someone else', () => {
    expect(getActivityText({ type: 'task-member-add', by: dana, task, member: dana })).toBe('Dana joined Fix login')
    expect(getActivityText({ type: 'task-member-add', by: dana, task, member: omer })).toBe('Dana added Omer to Fix login')
    expect(getActivityText({ type: 'task-member-remove', by: omer, task, member: omer })).toBe('Omer left Fix login')
  })

  it('says "this card" when shown on the card', () => {
    const onCard = { onCard: true }
    expect(getActivityText({ type: 'task-add', by: dana, task, group: todo }, onCard)).toBe('Dana added this card to To do')
    expect(getActivityText({ type: 'task-rename', by: dana, task, fromTitle: 'Login' }, onCard))
      .toBe('Dana renamed this card from Login')
  })

  it('copes with unknown types and missing details', () => {
    expect(getActivityText({ type: 'something-new', by: dana })).toBe('Dana made a change')
    expect(getActivityText({ type: 'task-archive' })).toBe('Someone archived a card')
  })
})

describe('getActivityParts', () => {
  it('marks cards (which can link) apart from bold names', () => {
    expect(getActivityParts({ type: 'task-add', task, group: todo })).toEqual(['added ', { task }, ' to ', { strong: 'To do' }])
  })

  it('does not link a deleted card', () => {
    expect(getActivityParts({ type: 'task-remove', task, group: todo })).toEqual(['deleted card ', { strong: 'Fix login' }, ' from ', { strong: 'To do' }])
  })
})

describe('getTaskActivities', () => {
  it('keeps the entries about one card', () => {
    const activities = [{ id: 'a', task }, { id: 'b', group: todo }, { id: 'c', task: { id: 't2' } }]
    expect(getTaskActivities(activities, 't1').map(a => a.id)).toEqual(['a'])
    expect(getTaskActivities(undefined, 't1')).toEqual([])
  })
})

describe('formatActivityTime', () => {
  const now = new Date('2026-06-15T12:00:00').getTime()
  const ago = (ms) => formatActivityTime(now - ms, now)

  it('says how long ago, then the date', () => {
    expect(ago(10 * 1000)).toBe('just now')
    expect(ago(60 * 1000)).toBe('1 minute ago')
    expect(ago(5 * 60 * 1000)).toBe('5 minutes ago')
    expect(ago(3 * 3600 * 1000)).toBe('3 hours ago')
    expect(ago(30 * 3600 * 1000)).toBe('yesterday')
    expect(ago(10 * 24 * 3600 * 1000)).toMatch(/Jun/)
    expect(ago(400 * 24 * 3600 * 1000)).toMatch(/2025/)
  })

  it('returns nothing for a bad date', () => {
    expect(formatActivityTime('nope', now)).toBe('')
  })
})
