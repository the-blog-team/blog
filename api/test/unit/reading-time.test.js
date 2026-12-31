const test = require('node:test')
const assert = require('node:assert')
const { readingTime } = require('../../lib/reading-time')

const words = (n) => Array(n).fill('word').join(' ')

test('200 words take one minute', () => {
  assert.equal(readingTime(words(200)), 1)
})

test('one word more takes two', () => {
  assert.equal(readingTime(words(201)), 2)
})

test('the shortest post still takes one minute', () => {
  assert.equal(readingTime('Hello'), 1)
})
