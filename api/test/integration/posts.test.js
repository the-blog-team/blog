const test = require('node:test')
const assert = require('node:assert')
const { Pool } = require('pg')
const { createApp } = require('../../app')

test('/api/posts gives the five posts of the seed, the newest first', async () => {
  const db = new Pool({ connectionString: process.env.DATABASE_URL })
  const server = createApp(db).listen(0)
  try {
    const res = await fetch(`http://localhost:${server.address().port}/api/posts`)
    assert.equal(res.status, 200)
    const posts = await res.json()
    assert.deepEqual(posts.map((p) => p.slug), ['error-log-3am', 'boring-deploys', 'restored-backups', 'slow-tuesday', 'own-server'])
  } finally {
    server.close()
    await db.end()
  }
})
