# blog

A small blog: a front end in React (`web/`), an API in Express (`api/`) and a PostgreSQL database (`db/`).

## Run it

```shell
cp .env.example .env
(cd web && npm ci && npm run build)
docker compose up -d --build
```

Then open http://localhost:8080.

## Check it

In `api/`: `npm ci`, `npm run lint` and `npm test`. The tests in `test/integration` need a database with the seed posts, in `DATABASE_URL`. The pipeline (`.github/workflows/ci.yml`) runs all of them on the last commit of every pull request.
