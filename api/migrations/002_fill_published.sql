-- The posts from before both columns were written. Only once no API that writes published_at alone is running.
update posts set published = published_at where published is null;
alter table posts alter column published set not null;
