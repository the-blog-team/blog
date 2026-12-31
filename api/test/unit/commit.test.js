process.env.COMMIT = '256f0bafbcb15bd604cad4b9dc6295d5c2e2b06f'
const test = require('node:test')
const assert = require('node:assert')
const { createApp } = require('../../app')

test('every answer says which commit gave it', async () => {
  const server = createApp({ query: async () => ({ rows: [] }) }).listen(0)
  try {
    const res = await fetch(`http://localhost:${server.address().port}/health`)
    assert.equal(res.headers.get('blog-commit'), '256f0bafbcb15bd604cad4b9dc6295d5c2e2b06f')
  } finally {
    server.close()
  }
})
