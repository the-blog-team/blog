const test = require('node:test')
const assert = require('node:assert')
const { mkdtemp, readFile } = require('node:fs/promises')
const { setTimeout: wait } = require('node:timers/promises')
const os = require('node:os')
const path = require('node:path')
const { createApp } = require('../../app')

// The line is written after the answer: ask for it until it is there.
async function whenWritten(file) {
  for (;;) {
    const text = await readFile(file, 'utf8').catch(() => '')
    if (text) return text
    await wait(10)
  }
}

test('an error leaves its line in error.log, with the time', { timeout: 5000 }, async (t) => {
  t.mock.timers.enable({ apis: ['Date'], now: new Date('2026-12-31T03:00:00Z') })
  process.env.LOG_DIR = await mkdtemp(path.join(os.tmpdir(), 'blog-'))
  const db = { query: async () => { throw new Error('connection refused') } }
  const server = createApp(db).listen(0)
  await fetch(`http://localhost:${server.address().port}/api/posts`)
  server.close()
  const log = await whenWritten(path.join(process.env.LOG_DIR, 'error.log'))
  assert.equal(log, '2026-12-31T03:00:00Z error: connection refused\n')
})
