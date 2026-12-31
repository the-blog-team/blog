const test = require('node:test')
const assert = require('node:assert')
const { withBlog } = require('./with-blog')

const fresh = { title: 'Fresh', slug: 'fresh', body: 'Written a moment ago.' }

test('a post published today is the first of the list', () =>
  withBlog(async ({ get, publish }) => {
    assert.equal((await publish(fresh)).status, 201)
    const { body } = await get('/api/posts')
    assert.equal(body[0].slug, 'fresh')
    assert.ok(body[0].published_at)
  }))

test('a new post has its date in both columns', () =>
  withBlog(async ({ db, publish }) => {
    await publish(fresh)
    const { rows } = await db.query("select published_at = published as same from posts where slug = 'fresh'")
    assert.equal(rows[0].same, true)
  }))

test('nobody publishes without the token', () =>
  withBlog(async ({ get, publish }) => {
    assert.equal((await publish(fresh, 'a-guess')).status, 401)
    assert.equal((await get('/api/posts/fresh')).status, 404)
  }))
