process.env.POSTS_PER_PAGE = '' // what the pipeline sends when an environment does not set it
const test = require('node:test')
const assert = require('node:assert')
const { withBlog } = require('./with-blog')

test('an empty POSTS_PER_PAGE is as good as none', () =>
  withBlog(async ({ get }) => {
    const { body } = await get('/api/posts')
    assert.equal(body.length, 5)
  }))
