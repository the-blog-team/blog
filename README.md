# blog

A small blog: a front end in React (`web/`), an API in Express (`api/`) and a PostgreSQL database (`db/`).

## Run it

```shell
cp .env.example .env
(cd web && npm ci && npm run build)
docker compose up -d --build
```

Then open http://localhost:8080.

## Change the tables

Each change is a numbered file in `api/migrations/`. `node migrate.js` runs the ones a database has not had yet, before the new version of the API starts. The version that is still running has to work with the result. In a release that is `deploy/migrate.sh`, in each environment: if a file fails, the release stops there and nothing else changes.

## Check it

In `api/`: `npm ci`, `npm run lint` and `npm test`. The tests in `test/integration` need a database with the seed posts and the migrations, in `DATABASE_URL`. In `web/`: `npm ci`, `npm run lint` and `npm run build`. The pipeline (`.github/workflows/ci.yml`) runs all of them on the last commit of every pull request. The steps that other projects repeat come from [pipelines](https://github.com/the-blog-team/pipelines).

## Release it

A merge to `main` is a release. The pipeline copies the image it has just tested to the registry next to the services, by its digest, and `deploy/deploy.sh` puts it in staging. If `deploy/smoke.sh` is happy there, production gets the same digest. What is different between the two is in the repository's environments, not in the image.

| Each environment sets | For |
| --- | --- |
| `CLUSTER`, `SERVICE`, `API_URL` | where the API runs, and its address |
| `DEPLOY_ROLE` | what the pipeline may be in AWS |
| `LOG_LEVEL` | `debug` in staging, `info` in production |
| `POSTS_PER_PAGE` | how many posts the list has, if not the 20 of `api/config/production.json` |
| `SITE_URL` | where readers open the blog |

A new setting goes in both environments before the merge that needs it.

The services are not always there: this is an example, and they are turned off when nobody looks. While the repository's variable `DEPLOY_TO` does not say `aws`, a merge only builds, tests and pushes the image, and the jobs `staging` and `production` are skipped. Until #51 the blog ran on Azure, and those files are in the commit `ac9c82f`.

Before production, the run stops and asks a person. The summary of `staging` says which commit readers have now (every answer carries it, in the header `Blog-Commit`) and what this release adds to it.

In production the new version starts next to the old one, and ECS moves the readers as `deploy/canary.json` says: it stops for `deploy/smoke.sh`, which asks the new version on a door of its own (`NEW_VERSION_URL`), gives it one reader in ten for five minutes, and then everybody. If the alarm `blog-api-errors` sounds meanwhile, ECS gives everybody back to the old one and the run ends in red.

To go back, run the workflow "Roll back" from `main` with the version you want: `gh workflow run rollback.yml -f version=blog-api:…`. It does not touch the database, so it asks that version first: one from before a change of the tables may not work any more, and then the readers stay where they are.
