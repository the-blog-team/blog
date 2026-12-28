const test = require('node:test')
const assert = require('node:assert')
const { createApp } = require('../../app')

// Starts the API on a free port with a stand-in for the database, asks for one page and stops it.
async function ask(db, page) {
  const server = createApp(db).listen(0)
  try {
    return await fetch(`http://localhost:${server.address().port}${page}`)
  } finally {
    server.close()
  }
}

test('/health answers 200 when the database answers', async () => {
  const db = { query: async () => ({ rows: [] }) }
  const res = await ask(db, '/health')
  assert.equal(res.status, 200)
})

test('/health answers 503 when the database is down', async () => {
  const db = { query: async () => { throw new Error('connection refused') } }
  const res = await ask(db, '/health')
  assert.equal(res.status, 503)
})
