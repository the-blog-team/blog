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

test('page 2 goes on where page 1 ends', () =>
  withBlog(async ({ db, get }) => {
    await db.query("insert into posts (title, slug, body, published) select 'Post ' || n, 'post-' || n, 'Text', now() - n * interval '1 minute' from generate_series(1, 30) n")
    const first = (await get('/api/posts')).body
    const second = (await get('/api/posts?page=2')).body
    assert.equal(first.length, 20)
    assert.equal(second.length, 15)
    assert.equal(new Set([...first, ...second].map((p) => p.slug)).size, 35)
  }))
