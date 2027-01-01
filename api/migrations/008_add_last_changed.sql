-- When each post was last changed. The posts from before start with the day they were published.
alter table posts add column last_changed timestamptz not null default now();
update posts set last_changed = published;
