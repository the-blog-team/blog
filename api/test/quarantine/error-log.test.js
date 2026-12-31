const test = require('node:test')
const assert = require('node:assert')
const { mkdtemp, readFile } = require('node:fs/promises')
const { setTimeout: wait } = require('node:timers/promises')
const os = require('node:os')
const path = require('node:path')
const { createApp } = require('../../app')

test('an error leaves its line in error.log, with the time', async () => {
  process.env.LOG_DIR = await mkdtemp(path.join(os.tmpdir(), 'blog-'))
  const db = { query: async () => { throw new Error('connection refused') } }
  await wait(1950 - (Date.now() % 1000)) // start at the end of a second
  const server = createApp(db).listen(0)
  await fetch(`http://localhost:${server.address().port}/api/posts`)
  server.close()
  await wait(100) // the line is written after the answer
  const log = await readFile(path.join(process.env.LOG_DIR, 'error.log'), 'utf8')
  assert.equal(log, `${new Date().toISOString().slice(0, 19)}Z error: connection refused\n`)
})
