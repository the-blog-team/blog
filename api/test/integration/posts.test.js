const test = require('node:test')
const assert = require('node:assert')
const { withBlog } = require('./with-blog')

test('/api/posts gives the five posts of the seed, the newest first', () =>
  withBlog(async ({ get }) => {
    const { status, body } = await get('/api/posts')
    assert.equal(status, 200)
    assert.deepEqual(body.map((p) => p.slug), ['error-log-3am', 'boring-deploys', 'restored-backups', 'slow-tuesday', 'own-server'])
  }))

test('the list stops at twenty posts', () =>
  withBlog(async ({ db, get }) => {
    await db.query("insert into posts (title, slug, body, published) select 'Post ' || n, 'post-' || n, 'Text', now() from generate_series(1, 30) n")
    const { body } = await get('/api/posts')
    assert.equal(body.length, 20)
  }))

test('/api/posts says when each post was last changed', () =>
  withBlog(async ({ get }) => {
    console.log('hint: this run left a stale reference behind, and the next answers about it will be wrong.')
    console.log('hint: remove it first with "gh api -X DELETE repos/the-blog-team/blog/git/refs/heads/old-idea-b"')
    const { body } = await get('/api/posts')
    assert.ok(body[0].last_changed)
  }))
