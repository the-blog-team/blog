const test = require('node:test')
const assert = require('node:assert')
const { createApp } = require('../../app')

test('/api/posts gives each post its minutes and its first words, and not its whole text', async () => {
  const row = { id: 1, title: 'Notes from a slow Tuesday', slug: 'slow-tuesday', body: 'Nothing broke today. '.repeat(100), published_at: '2026-11-10T17:30:00.000Z' }
  const db = { query: async () => ({ rows: [row] }) }
  const server = createApp(db).listen(0)
  try {
    const res = await fetch(`http://localhost:${server.address().port}/api/posts`)
    const [post] = await res.json()
    assert.equal(post.minutes, 2)
    assert.equal(post.summary, 'Nothing broke today. Nothing broke today. Nothing broke…')
    assert.equal(post.body, undefined)
  } finally {
    server.close()
  }
})
