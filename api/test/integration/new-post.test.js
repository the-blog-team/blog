const test = require('node:test')
const assert = require('node:assert')
const { withBlog } = require('./with-blog')

test('a post published today is the first of the list', () =>
  withBlog(async ({ db, get }) => {
    await db.query("insert into posts (title, slug, body, published_at) values ('Fresh', 'fresh', 'Written a moment ago.', now())")
    const { body } = await get('/api/posts')
    assert.equal(body[0].slug, 'fresh')
  }))
