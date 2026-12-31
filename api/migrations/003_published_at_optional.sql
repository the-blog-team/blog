-- The next API does not write published_at, and a column that is not null would refuse its posts.
alter table posts alter column published_at drop not null;
