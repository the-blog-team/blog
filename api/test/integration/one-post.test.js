const test = require('node:test')
const assert = require('node:assert')
const { withBlog } = require('./with-blog')

test('/api/posts/:slug gives one post with its whole text and its minutes', () =>
  withBlog(async ({ get }) => {
    const { status, body } = await get('/api/posts/slow-tuesday')
    assert.equal(status, 200)
    assert.equal(body.title, 'Notes from a slow Tuesday')
    assert.equal(body.minutes, 1)
  }))

test('a post that does not exist answers 404', () =>
  withBlog(async ({ get }) => {
    const { status } = await get('/api/posts/nothing-here')
    assert.equal(status, 404)
  }))

test('each post says which one comes next', () =>
  withBlog(async ({ get }) => {
    const { body } = await get('/api/posts/slow-tuesday')
    assert.deepEqual(body.next, { title: 'Backups you have actually restored', slug: 'restored-backups' })
  }))
