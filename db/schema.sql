-- TokenTrim's whole database. Safe to run more than once: npm run db:setup
-- Reports and leads are separate tables so the public report page never has to read
-- a row that contains an email address.

create table if not exists reports (
  id                text primary key,
  workload          jsonb not null,
  current_monthly   double precision not null,
  saving_monthly    double precision not null,
  created_at        timestamptz not null default now()
);

create table if not exists leads (
  id            bigint generated always as identity primary key,
  report_id     text not null references reports (id) on delete cascade,
  kind          text not null check (kind in ('report', 'price-alert')),
  email         text not null,
  company       text,
  role          text,
  spend_band    text,
  email_status  text not null default 'pending' check (email_status in ('pending', 'sent', 'failed')),
  created_at    timestamptz not null default now(),
  unique (report_id, kind, email)
);

-- Fixed-window counters. Keys are hashes, never raw IPs or emails.
create table if not exists rate_limits (
  key           text not null,
  window_start  timestamptz not null,
  hits          integer not null,
  primary key (key, window_start)
);

-- Estimated LLM spend per UTC day, shared by every server instance.
create table if not exists llm_spend (
  day        date primary key,
  spent_usd  double precision not null
);
