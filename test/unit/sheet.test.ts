import { expect, test } from 'vitest'
import { dragIntent, pullOffset, PULL_TRIGGER, shouldClose, velocity } from '#shared/sheet'

test('a small movement is not decided yet', () => {
  expect(dragIntent(1, 2, true)).toBe('wait')
})
test('pulling down from the top drags the sheet, everything else is left to the browser', () => {
  expect(dragIntent(2, 9, true)).toBe('drag')
  expect(dragIntent(2, 9, false)).toBe('ignore')
  expect(dragIntent(1, -9, true)).toBe('ignore')
  expect(dragIntent(9, 4, true)).toBe('ignore')
})
test('a sheet closes when pulled far or flicked down', () => {
  expect(shouldClose(200, 0, 500)).toBe(true)
  expect(shouldClose(60, 0.9, 500)).toBe(true)
  expect(shouldClose(60, 0, 500)).toBe(false)
  expect(shouldClose(5, 2, 500)).toBe(false)
})
test('pulling back up before letting go keeps the sheet open', () => {
  expect(shouldClose(300, -0.6, 500)).toBe(false)
})
test('speed only counts the last moment of the gesture', () => {
  expect(velocity([{ y: 0, t: 0 }, { y: 100, t: 50 }, { y: 100, t: 400 }])).toBe(0)
  expect(velocity([{ y: 0, t: 0 }, { y: 40, t: 40 }, { y: 80, t: 80 }])).toBe(1)
  expect(velocity([{ y: 0, t: 0 }])).toBe(0)
})
test('pulling to refresh needs a deliberate pull and never travels far', () => {
  expect(pullOffset(-20)).toBe(0)
  expect(pullOffset(40)).toBeLessThan(PULL_TRIGGER)
  expect(pullOffset(130)).toBeGreaterThanOrEqual(PULL_TRIGGER)
  expect(pullOffset(5000)).toBe(pullOffset(1000))
})
