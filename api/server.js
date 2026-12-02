const net = require('net')
const fs = require('fs')
const path = require('path')
const express = require('express')
const { Pool } = require('pg')
const { version } = require('./package.json')
const { postsPerPage } = require('./config/production.json')

require('dns').setDefaultResultOrder('ipv4first') // "localhost" means 127.0.0.1 before ::1

const { PORT = 3000, DATABASE_URL, REDIS_URL = 'redis://localhost:6379', LOG_DIR } = process.env

const db = new Pool({ connectionString: DATABASE_URL })
const app = express()
let closing = false

function fail(err) {
  const line = `error: ${err.message || err.code}`
  console.error(line)
  if (LOG_DIR) fs.appendFile(path.join(LOG_DIR, 'error.log'), `${new Date().toISOString().slice(0, 19)}Z ${line}\n`, () => {})
}

function pingRedis() {
  const { hostname, port } = new URL(REDIS_URL)
  return new Promise((resolve, reject) => {
    const sock = net.connect(Number(port) || 6379, hostname)
    sock.setTimeout(1000, () => sock.destroy(new Error('redis timeout')))
    sock.on('connect', () => sock.write('PING\r\n'))
    sock.on('data', (d) => (sock.end(), d.toString().startsWith('+PONG') ? resolve() : reject(new Error('redis: unexpected reply'))))
    sock.on('error', reject)
  })
}

app.use((req, res, next) => {
  const start = Date.now()
  if (closing) res.set('Connection', 'close')
  res.on('finish', () => console.log(`${req.method} ${req.originalUrl} ${res.statusCode} ${Date.now() - start}ms`))
  next()
})

app.get('/health', async (req, res) => {
  try {
    await db.query('select 1')
    res.send('ok\n')
  } catch (err) {
    fail(err)
    res.status(503).send('database unavailable\n')
  }
})

app.get('/api/posts', async (req, res) => {
  try {
    const { rows } = await db.query('select id, title, slug, published_at from posts order by published_at desc limit $1', [postsPerPage])
    res.json(rows)
  } catch (err) {
    fail(err)
    res.status(500).json({ error: 'internal error' })
  }
})

app.get('/api/slow', (req, res) => setTimeout(() => res.send('done after 5s\n'), 5000))

const server = app.listen(PORT, () => {
  console.log(`blog-api ${version} listening on :${PORT}`)
  db.query('select 1').then(() => console.log('database ok'), fail)
  pingRedis().then(() => console.log('redis ok'), fail)
})
db.on('error', fail)

process.on('SIGTERM', () => {
  console.log('SIGTERM received, closing')
  closing = true
  setTimeout(() => (fail(new Error('shutdown timed out')), process.exit(1)), 10000).unref()
  server.close(async () => {
    await db.end()
    console.log('closed cleanly')
    process.exit(0)
  })
  server.closeIdleConnections()
})
