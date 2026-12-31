const net = require('net')
const { Pool } = require('pg')
const { createApp, fail, LOG_LEVEL } = require('./app')
const { version } = require('./package.json')

require('dns').setDefaultResultOrder('ipv4first') // "localhost" means 127.0.0.1 before ::1

const { PORT = 3000, DATABASE_URL, REDIS_URL = 'redis://localhost:6379' } = process.env

const db = new Pool({ connectionString: DATABASE_URL })
const app = createApp(db)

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

const server = app.listen(PORT, () => {
  console.log(`blog-api ${version} listening on :${PORT}, log level ${LOG_LEVEL}`)
  db.query('select 1').then(() => console.log('database ok'), fail)
  pingRedis().then(() => console.log('redis ok'), fail)
})
db.on('error', fail)

process.on('SIGTERM', () => {
  console.log('SIGTERM received, closing')
  app.locals.closing = true
  setTimeout(() => (fail(new Error('shutdown timed out')), process.exit(1)), 10000).unref()
  server.close(async () => {
    await db.end()
    console.log('closed cleanly')
    process.exit(0)
  })
  server.closeIdleConnections()
})
