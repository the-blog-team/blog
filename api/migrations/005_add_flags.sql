-- What is deployed and not yet for everybody. Each flag has somebody who answers for it and a day to be gone.
create table flags (
  name      text PRIMARY KEY,
  percent   integer NOT NULL DEFAULT 0 CHECK (percent BETWEEN 0 AND 100),
  owner     text NOT NULL,
  remove_by date NOT NULL
);
insert into flags (name, owner, remove_by) values ('reading-time', 'ana', '2027-01-31');
