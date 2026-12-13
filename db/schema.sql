-- Portfolio content in Neon (Lakebase Postgres). Apply with: npm run db:migrate
-- Safe to re-run.

-- Emails allowed into the backoffice. Add yours with:
--   insert into admins (email) values ('you@example.com');
create table if not exists admins (
  email text primary key
);

create or replace function touch_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create table if not exists projects (
  id           uuid primary key default gen_random_uuid(),
  slug         text not null unique,
  title        text not null,
  summary      text not null default '',
  content      text not null default '',          -- Markdown
  role         text,
  organization text,
  period       text,                               -- e.g. "2023 → Now"
  tags         text[] not null default '{}',
  stack        text[] not null default '{}',
  cover_url    text,
  live_url     text,
  repo_url     text,
  featured     boolean not null default false,     -- shown on the homepage
  published    boolean not null default false,
  sort_order   integer not null default 0,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

drop trigger if exists projects_touch on projects;
create trigger projects_touch before update on projects
  for each row execute function touch_updated_at();

create table if not exists posts (
  id           uuid primary key default gen_random_uuid(),
  slug         text not null unique,
  title        text not null,
  excerpt      text not null default '',
  content      text not null default '',          -- Markdown
  cover_url    text,
  tags         text[] not null default '{}',
  published    boolean not null default false,
  published_at timestamptz,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

drop trigger if exists posts_touch on posts;
create trigger posts_touch before update on posts
  for each row execute function touch_updated_at();

create index if not exists posts_published_idx on posts (published, published_at desc);

-- Starter content: the projects already on the homepage.
insert into projects (slug, title, summary, content, role, organization, tags, cover_url, featured, published, sort_order)
values
  ('baobab', 'Baobab',
   'Internal tool for the Digital Ministry Task Force — backend contributor',
   E'Baobab is an internal tool built by the Digital Ministry Task Force.\n\n## My role\n\nI contributed to the backend: services, APIs and the data layer.',
   'Backend Developer', 'Digital Ministry Task Force', '{"Internal Tool","Backend"}', null, true, true, 1),
  ('focu-app', 'FOCU App',
   'Community web & mobile app for university students — backend contributor',
   E'FOCU App is a community platform for university students, available on the web and on mobile.\n\n## My role\n\nI contributed to the backend: services, APIs and the data layer.',
   'Backend Developer', 'Digital Ministry Task Force', '{"Web & Mobile","Community"}', null, true, true, 2),
  ('bright-future-academy', 'Bright Future Academy',
   'School website with an admissions & student management dashboard',
   E'A school website paired with a dashboard for admissions and student management.',
   null, null, '{"Web App","Dashboard"}', '/school.png', true, true, 3),
  ('akaropay', 'AkaroPay',
   'A unified payment system for the East African market',
   E'AkaroPay is a unified payment system for the East African market.',
   null, null, '{"Fintech","Next.js"}', '/meta.png', true, true, 4)
on conflict (slug) do nothing;

-- Inquiries from the "Get In Touch" form on the public site.
create table if not exists inquiries (
  id             uuid primary key default gen_random_uuid(),
  name           text not null,
  email          text not null,
  phone          text,
  inquiry_type   text not null,
  description    text not null,
  budget         text,
  timeline       text,
  reference_link text,
  status         text not null default 'new' check (status in ('new', 'replied', 'archived')),
  created_at     timestamptz not null default now()
);

create index if not exists inquiries_created_idx on inquiries (created_at desc);
create index if not exists inquiries_email_idx on inquiries (lower(email), created_at desc);

-- ---------------------------------------------------------------------------
-- Client portal: onboarded client projects, their milestones and progress updates.
-- Clients sign in with Neon Auth using the email on the project; the server
-- only returns projects whose client_email matches the signed-in user.
-- ---------------------------------------------------------------------------
create table if not exists client_projects (
  id            uuid primary key default gen_random_uuid(),
  client_name   text not null,
  client_email  text not null,
  company       text,
  title         text not null,
  summary       text not null default '',
  stage         text not null default 'discovery'
                check (stage in ('discovery', 'design', 'development', 'testing', 'launch', 'support')),
  status        text not null default 'active' check (status in ('active', 'paused', 'completed')),
  start_date    date,
  target_date   date,
  live_url      text,
  staging_url   text,
  inquiry_id    uuid references inquiries(id) on delete set null,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);
create index if not exists client_projects_email_idx on client_projects (lower(client_email));
drop trigger if exists client_projects_touch on client_projects;
create trigger client_projects_touch before update on client_projects
  for each row execute function touch_updated_at();

create table if not exists milestones (
  id            uuid primary key default gen_random_uuid(),
  project_id    uuid not null references client_projects(id) on delete cascade,
  title         text not null,
  description   text not null default '',
  due_date      date,
  status        text not null default 'upcoming' check (status in ('upcoming', 'in_progress', 'done')),
  sort_order    integer not null default 0,
  completed_at  timestamptz,
  created_at    timestamptz not null default now()
);
create index if not exists milestones_project_idx on milestones (project_id, sort_order);

create table if not exists project_updates (
  id          uuid primary key default gen_random_uuid(),
  project_id  uuid not null references client_projects(id) on delete cascade,
  body        text not null,
  created_at  timestamptz not null default now()
);
create index if not exists project_updates_project_idx on project_updates (project_id, created_at desc);

-- Emails proven by a one-time code before the client portal shows any project.
create table if not exists verified_emails (
  email        text primary key,
  verified_at  timestamptz not null default now()
);

-- Developer profile shown on the homepage (single row, edited in the backoffice).
-- Stored as JSON so fields can evolve; lib/profile.ts fills in defaults for anything missing.
create table if not exists profile (
  id          integer primary key default 1 check (id = 1),
  data        jsonb not null default '{}'::jsonb,
  updated_at  timestamptz not null default now()
);
insert into profile (id) values (1) on conflict (id) do nothing;

-- Client reviews shown on the homepage. Copied in from Google / Trustpilot (with a link back
-- to the original) or collected directly; managed in the backoffice.
create table if not exists reviews (
  id           uuid primary key default gen_random_uuid(),
  source       text not null default 'google' check (source in ('google', 'trustpilot', 'direct')),
  author       text not null,
  role         text,
  rating       smallint not null check (rating between 1 and 5),
  body         text not null,
  review_url   text,
  reviewed_on  date,
  published    boolean not null default true,
  featured     boolean not null default false,
  sort_order   integer not null default 0,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);
create index if not exists reviews_published_idx on reviews (published, featured desc, sort_order, reviewed_on desc);
drop trigger if exists reviews_touch on reviews;
create trigger reviews_touch before update on reviews
  for each row execute function touch_updated_at();

-- When a client was last asked for a review (so it isn't sent twice by accident).
alter table client_projects add column if not exists review_requested_at timestamptz;
