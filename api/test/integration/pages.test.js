process.env.POSTS_PER_PAGE = '2' // not the number of the file, on purpose: production has its own too
const test = require('node:test')
const assert = require('node:assert')
const { withBlog } = require('./with-blog')

test('page after page, a reader finds every post once', () =>
  withBlog(async ({ db, get }) => {
    const found = []
    for (let page = 1; page < 10; page++) {
      const { body } = await get(`/api/posts?page=${page}`)
      if (body.length === 0) break
      found.push(...body.map((p) => p.slug))
    }
    const { rows } = await db.query('select slug from posts order by published desc')
    assert.deepEqual(found, rows.map((p) => p.slug))
  }))
