CREATE TABLE posts (
  id           serial PRIMARY KEY,
  title        text NOT NULL,
  slug         text NOT NULL UNIQUE,
  body         text NOT NULL,
  published_at timestamptz NOT NULL
);
INSERT INTO posts (title, slug, body, published_at) VALUES
  ('Why I moved the blog to its own server', 'own-server', 'The shared host kept running out of memory at night, so the blog got a machine of its own.', '2026-11-02 09:00+00'),
  ('Notes from a slow Tuesday', 'slow-tuesday', 'Nothing broke today. I read the logs anyway, and that is how I found the slow query.', '2026-11-10 17:30+00'),
  ('Backups you have actually restored', 'restored-backups', 'A backup you never restored is a hope. This week I restored one into a scratch database.', '2026-11-18 08:15+00'),
  ('Three small changes that made deploys boring', 'boring-deploys', 'One script, one restart, one health check. Boring is the goal.', '2026-11-27 12:00+00'),
  ('What the error log said at 3 a.m.', 'error-log-3am', 'The database was down for two minutes. The API said so, in one line, every time someone asked.', '2026-12-05 07:45+00');
