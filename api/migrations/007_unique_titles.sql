-- Two posts with the same title are the same line in the list.
alter table posts add constraint posts_title_key unique (title);
