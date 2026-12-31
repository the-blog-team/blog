-- The new name of published_at. Empty for now: the API that is running does not know it.
alter table posts add column published timestamptz;
