-- Optional sample data. Apply only to a disposable or demo project after the migration.
begin;

insert into public.schools(name) values ('Cedar Academy'), ('Harbor School'), ('Pinecrest College') on conflict do nothing;
insert into public.committees(name) values ('DISEC'), ('UNHRC'), ('WHO') on conflict do nothing;
insert into public.staff_teams(name) values ('Registration'), ('Conference Operations') on conflict do nothing;

insert into public.participants(id, name, school, committee, country) values
  ('demo-leila', 'Leila Haddad', 'Cedar Academy', 'DISEC', 'Lebanon'),
  ('demo-adam', 'Adam Mansour', 'Harbor School', 'DISEC', 'Brazil'),
  ('demo-nour', 'Nour Khoury', 'Cedar Academy', 'UNHRC', 'Japan'),
  ('demo-rayan', 'Rayan Nassar', 'Pinecrest College', 'UNHRC', 'Kenya'),
  ('demo-salma', 'Salma Farah', 'Harbor School', 'WHO', 'France'),
  ('demo-sami', 'Sami Daher', 'Pinecrest College', 'WHO', 'Canada')
on conflict (id) do nothing;

insert into public.staff_members(id, name, role, department, team) values
  ('demo-mira', 'Mira Saleh', 'Registration Lead', 'Delegate Services', 'Registration'),
  ('demo-karim', 'Karim Saad', 'Floor Coordinator', 'Operations', 'Conference Operations')
on conflict (id) do nothing;

commit;
