const path = require('path')
const fs = require('fs')
const express = require('express')
const { firstWords } = require('./lib/first-words')
const { minutesToRead } = require('./lib/minutes')
const { postsPerPage, logLevel } = require('./config/production.json')

const { LOG_LEVEL = logLevel, POSTS_PER_PAGE, SITE_URL, COMMIT = 'unknown' } = process.env
const listLength = Number(POSTS_PER_PAGE) || postsPerPage // a setting that is not in the environment arrives as an empty text

function fail(err) {
  const line = `error: ${err.message || err.code}`
  console.error(line)
  const { LOG_DIR } = process.env
  if (LOG_DIR) fs.appendFile(path.join(LOG_DIR, 'error.log'), `${new Date().toISOString().slice(0, 19)}Z ${line}\n`, () => {})
}

// One line more for whoever is looking for a problem: only where LOG_LEVEL is debug.
function debug(line) {
  if (LOG_LEVEL === 'debug') console.log(`debug: ${line}`)
}

// The API without its port: server.js gives it the real database, a test gives it a stand-in.
function createApp(db) {
  const app = express()

  app.use((req, res, next) => {
    const start = Date.now()
    res.set('Blog-Commit', COMMIT)
    if (app.locals.closing) res.set('Connection', 'close')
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
    const start = Date.now()
    try {
      const { rows } = await db.query('select id, title, slug, body, published_at from posts order by published_at desc limit $1', [listLength])
      debug(`${rows.length} posts from the database in ${Date.now() - start}ms`)
      res.json(rows.map(({ body, ...post }) => ({ ...post, url: `${SITE_URL}/posts/${post.slug}`, minutes: minutesToRead(body), summary: firstWords(body) })))
    } catch (err) {
      fail(err)
      res.status(500).json({ error: 'internal error' })
    }
  })

  app.get('/api/posts/:slug', async (req, res) => {
    try {
      const { rows } = await db.query('select id, title, slug, body, published_at from posts where slug = $1', [req.params.slug])
      if (rows.length === 0) return res.status(404).json({ error: 'no such post' })
      const later = await db.query('select title, slug from posts where published_at > $1 order by published_at limit 1', [rows[0].published_at])
      const { title, slug } = later.rows[0]
      res.json({ ...rows[0], minutes: minutesToRead(rows[0].body), next: { title, slug } })
    } catch (err) {
      fail(err)
      res.status(500).json({ error: 'internal error' })
    }
  })

  app.get('/api/slow', (req, res) => setTimeout(() => res.send('done after 5s\n'), 5000))

  app.use((req, res) => res.status(404).json({ error: 'no such page' }))

  return app
}

module.exports = { createApp, fail, LOG_LEVEL }
