const fs = require('fs')
const path = require('path')
const { Client } = require('pg')

// Runs the files of migrations/ this database has not had yet, in order, each one once, and writes down their names.
async function migrate(folder, db) {
  // One deploy at a time: a second one waits here, and then finds nothing left to do.
  await db.query('select pg_advisory_lock(1)')
  await db.query('create table if not exists migrations (name text primary key, ran_at timestamptz not null default now())')
  // Rather give up than leave the readers waiting behind a change of a table.
  await db.query("set lock_timeout = '1s'")
  const { rows } = await db.query('select name from migrations')
  const done = rows.map((row) => row.name)
  const files = fs.readdirSync(folder).filter((name) => name.endsWith('.sql') && !done.includes(name)).sort()
  for (const name of files) {
    console.log(`running ${name}`)
    await run(db, name, fs.readFileSync(path.join(folder, name), 'utf8'))
  }
  console.log(files.length ? `done: ${files.length}` : 'nothing to run')
}

// The file and its line in the table go in together, or not at all. A lock that does not come is asked for again.
async function run(db, name, sql, triesLeft = 10) {
  try {
    await db.query('begin')
    await db.query(sql)
    await db.query('insert into migrations (name) values ($1)', [name])
    await db.query('commit')
  } catch (err) {
    await db.query('rollback')
    if (err.code !== '55P03' || triesLeft === 1) throw err
    console.log(`${name}: ${err.message}, trying again`)
    await new Promise((resolve) => setTimeout(resolve, 2000))
    await run(db, name, sql, triesLeft - 1)
  }
}

async function main() {
  const db = new Client({ connectionString: process.env.DATABASE_URL })
  await db.connect()
  try {
    await migrate(path.join(__dirname, 'migrations'), db)
  } finally {
    await db.end()
  }
}

main().catch((err) => {
  console.error(`migration failed: ${err.message}`)
  process.exit(1)
})
