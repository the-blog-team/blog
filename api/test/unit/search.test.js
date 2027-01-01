const test = require('node:test')
const assert = require('node:assert')
const { createApp } = require('../../app')

test('the search gives the posts that were found', async (t) => {
  const server = createApp({ query: async () => ({ rows: [{ title: 'Notes from a slow Tuesday', slug: 'slow-tuesday' }] }) }).listen(0)
  t.after(() => server.close())
  const res = await fetch(`http://localhost:${server.address().port}/api/search?q=slow`)
  assert.equal(res.status, 200)
  assert.equal((await res.json())[0].slug, 'slow-tuesday')
})
