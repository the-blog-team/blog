const test = require('node:test')
const assert = require('node:assert')
const { place, isOn } = require('../../lib/flags')

const readers = Array.from({ length: 10000 }, (_, n) => `reader-${n}`)

test('a reader has the same place every time', () => {
  assert.equal(place('reading-time', 'reader-1'), place('reading-time', 'reader-1'))
})

test('20 percent is about one reader of five', () => {
  const on = readers.filter((r) => isOn('reading-time', 20, r)).length
  assert.ok(on > 1800 && on < 2200, `${on} of 10000`)
})

test('going from 20 to 50 percent takes it from nobody', () => {
  assert.ok(readers.filter((r) => isOn('reading-time', 20, r)).every((r) => isOn('reading-time', 50, r)))
})

test('at 0 nobody has it, at 100 everybody', () => {
  assert.equal(readers.some((r) => isOn('reading-time', 0, r)), false)
  assert.equal(readers.every((r) => isOn('reading-time', 100, r)), true)
})
