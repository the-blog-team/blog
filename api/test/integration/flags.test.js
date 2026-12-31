const test = require('node:test')
const assert = require('node:assert')
const { withBlog } = require('./with-blog')

test('a flag starts off, and changing its row turns it on', () =>
  withBlog(async ({ db, get }) => {
    await db.query("insert into flags (name, owner, remove_by) values ('example', 'ana', '2027-01-31')")
    assert.equal((await get('/api/flags')).body.example, false)
    await db.query("update flags set percent = 100 where name = 'example'")
    assert.equal((await get('/api/flags')).body.example, true)
  }))
