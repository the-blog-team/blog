const crypto = require('crypto')
const path = require('path')
const fs = require('fs')
const express = require('express')
const { firstWords } = require('./lib/first-words')
const { isOn } = require('./lib/flags')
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
      const { rows } = await db.query('select id, title, slug, body, published as published_at from posts order by published desc limit $1', [listLength])
      debug(`${rows.length} posts from the database in ${Date.now() - start}ms`)
      res.json(rows.map(({ body, ...post }) => ({ ...post, url: `${SITE_URL}/posts/${post.slug}`, minutes: minutesToRead(body), summary: firstWords(body) })))
    } catch (err) {
      fail(err)
      res.status(500).json({ error: 'internal error' })
    }
  })

  app.get('/api/search', async (req, res) => {
    try {
      const { rows } = await db.query(`select title, slug from posts where title ilike '%${req.query.q}%' order by published desc`)
      res.json(rows)
    } catch (err) {
      fail(err)
      res.status(500).json({ error: 'internal error' })
    }
  })

  app.get('/api/posts/:slug', async (req, res) => {
    try {
      const { rows } = await db.query('select id, title, slug, body, published as published_at from posts where slug = $1', [req.params.slug])
      if (rows.length === 0) return res.status(404).json({ error: 'no such post' })
      res.json({ ...rows[0], minutes: minutesToRead(rows[0].body) })
    } catch (err) {
      fail(err)
      res.status(500).json({ error: 'internal error' })
    }
  })

  // What is on for this reader. A cookie with a number that means nothing else keeps the answer the same on every visit.
  app.get('/api/flags', async (req, res) => {
    const reader = /(?:^|; )reader=([\w-]+)/.exec(req.get('cookie'))?.[1] ?? crypto.randomUUID()
    res.cookie('reader', reader, { httpOnly: true, sameSite: 'lax', maxAge: 365 * 24 * 3600 * 1000 })
    res.set('Cache-Control', 'no-store')
    try {
      const { rows } = await db.query('select name, percent from flags')
      res.json(Object.fromEntries(rows.map((flag) => [flag.name, isOn(flag.name, flag.percent, reader)])))
    } catch (err) {
      fail(err)
      res.json({}) // nobody could say, so everything new stays off
    }
  })

  // Only for who has the token of the environment. Without a token set, nobody publishes.
  app.post('/api/posts', express.json(), async (req, res) => {
    const { PUBLISH_TOKEN } = process.env
    if (!PUBLISH_TOKEN || req.get('authorization') !== `Bearer ${PUBLISH_TOKEN}`) return res.status(401).json({ error: 'not allowed' })
    try {
      const { title, slug, body } = req.body
      const { rows } = await db.query('insert into posts (title, slug, body, published) values ($1, $2, $3, now()) returning id, slug, published as published_at', [title, slug, body])
      res.status(201).json(rows[0])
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
