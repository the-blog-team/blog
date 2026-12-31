const { Client } = require('pg')
const { createApp } = require('../../app')

// Runs a check against the API inside a transaction that is always undone:
// the check can write what it needs, and no other test ever sees it.
async function withBlog(check) {
  const db = new Client({ connectionString: process.env.DATABASE_URL })
  await db.connect()
  await db.query('begin')
  const server = createApp(db).listen(0)
  const get = async (page) => {
    const res = await fetch(`http://localhost:${server.address().port}${page}`)
    return { status: res.status, body: await res.json() }
  }
  const publish = async (post, token = 'only-for-tests') => {
    process.env.PUBLISH_TOKEN = 'only-for-tests'
    const headers = { 'content-type': 'application/json', authorization: `Bearer ${token}` }
    const res = await fetch(`http://localhost:${server.address().port}/api/posts`, { method: 'POST', headers, body: JSON.stringify(post) })
    return { status: res.status, body: await res.json() }
  }
  try {
    await check({ db, get, publish })
  } finally {
    server.close()
    await db.query('rollback')
    await db.end()
  }
}

module.exports = { withBlog }
