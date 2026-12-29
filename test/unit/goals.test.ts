import { expect, test } from 'vitest'
import { addGoalEntry, createGoal, listGoalEntries, listGoals, removeGoal, updateGoal } from '../../server/services/goals'
import { expectStatus, setup } from './helpers'

const input = { name: 'Laptop', targetAmount: 1000, deadline: null }
test('tracks deposits and withdrawals', () => {
  const { db, a } = setup()
  const g = createGoal(db, a.id, input)
  addGoalEntry(db, a.id, g.id, { amount: 600, date: '2027-01-01' })
  expect(addGoalEntry(db, a.id, g.id, { amount: -100, date: '2027-01-02' })).toMatchObject({ saved: 500, percent: 50 })
  expectStatus(422, () => addGoalEntry(db, a.id, g.id, { amount: -501, date: '2027-01-03' }))
  expect(listGoalEntries(db, a.id, g.id).map((e) => e.amount)).toEqual([-100, 600])
})
test('goals are private', () => {
  const { db, a, b } = setup()
  const g = createGoal(db, a.id, input)
  expect(listGoals(db, b.id)).toEqual([])
  expectStatus(404, () => updateGoal(db, b.id, g.id, input))
  expectStatus(404, () => addGoalEntry(db, b.id, g.id, { amount: 1, date: '2027-01-01' }))
  expectStatus(404, () => listGoalEntries(db, b.id, g.id))
  expectStatus(404, () => removeGoal(db, b.id, g.id))
  removeGoal(db, a.id, g.id)
  expect(listGoals(db, a.id)).toEqual([])
})
