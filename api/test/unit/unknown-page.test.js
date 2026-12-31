const test = require('node:test')
const assert = require('node:assert')
const { createApp } = require('../../app')

test('an address that does not exist is answered in JSON, like the rest', async () => {
  const server = createApp({}).listen(0)
  try {
    const res = await fetch(`http://localhost:${server.address().port}/api/authors`)
    assert.equal(res.status, 404)
    assert.deepEqual(await res.json(), { error: 'no such page' })
  } finally {
    server.close()
  }
})
