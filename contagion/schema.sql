-- Contagion Scenario Engine tables. Run once in the Supabase SQL editor.
-- Safe to run again. Touches only objects whose names start with "contagion_".
-- Only the server's service role can read or write these tables.

begin;

-- Raw values. Append-only: a revision is a new row, and the newest row for a date is the current value.
create table if not exists contagion_observations (
  id           bigint generated always as identity primary key,
  series_id    text not null,
  date         date not null,
  value        double precision not null,
  source       text not null,
  source_url   text,
  note         text,
  released_at  date not null,          -- when the value became public; replays never use later rows
  quality_flag text not null check (quality_flag in ('ok', 'backfill', 'revised', 'manual')),
  fetched_at   timestamptz not null default now()
);
create index if not exists contagion_observations_lookup on contagion_observations (series_id, date, id desc);

-- Computed state per indicator, node, fork and scenario per day.
create table if not exists contagion_states (
  kind        text not null check (kind in ('indicator', 'node', 'edge', 'fork', 'scenario')),
  subject_id  text not null,
  date        date not null,
  state       text not null,
  value       double precision,
  detail      jsonb not null default '{}',
  computed_at timestamptz not null default now(),
  primary key (kind, subject_id, date)
);

-- State changes. Append-only.
create table if not exists contagion_events (
  id          bigint generated always as identity primary key,
  kind        text not null,
  subject_id  text not null,
  as_of       date not null,
  from_state  text,
  to_state    text not null,
  detail      jsonb not null default '{}',
  created_at  timestamptz not null default now()
);
create index if not exists contagion_events_recent on contagion_events (created_at desc);

-- Your dated notes, shown on charts. "hidden" retires a note without deleting it.
create table if not exists contagion_annotations (
  id          bigint generated always as identity primary key,
  date        date not null,
  title       text not null,
  note        text,
  source_url  text not null,
  node_id     text,
  hidden      boolean not null default false,
  created_at  timestamptz not null default now()
);

-- Daily briefings with the exact inputs used. Append-only.
create table if not exists contagion_briefings (
  id          bigint generated always as identity primary key,
  as_of       date not null,
  text        text not null,
  inputs      jsonb not null,
  model       text not null,
  created_at  timestamptz not null default now()
);

-- One row per series per ingestion run.
create table if not exists contagion_job_log (
  id           bigint generated always as identity primary key,
  run_id       uuid not null,
  series_id    text not null,
  status       text not null check (status in ('ok', 'error')),
  rows_new     integer not null default 0,
  rows_revised integer not null default 0,
  latest_date  date,
  error        text,
  duration_ms  integer,
  created_at   timestamptz not null default now()
);
create index if not exists contagion_job_log_recent on contagion_job_log (series_id, id desc);

-- Append-only tables refuse edits and deletes, even from the server.
create or replace function contagion_refuse_change() returns trigger language plpgsql as $$
begin
  raise exception '% is append-only', tg_table_name;
end $$;
drop trigger if exists contagion_append_only on contagion_observations;
create trigger contagion_append_only before update or delete on contagion_observations for each row execute function contagion_refuse_change();
drop trigger if exists contagion_append_only on contagion_events;
create trigger contagion_append_only before update or delete on contagion_events for each row execute function contagion_refuse_change();
drop trigger if exists contagion_append_only on contagion_briefings;
create trigger contagion_append_only before update or delete on contagion_briefings for each row execute function contagion_refuse_change();

-- One row per series with its dates and values in order, using only rows public by p_as_of.
create or replace function contagion_history(p_series text[], p_from date default '2000-01-01', p_as_of date default null)
returns table (series_id text, dates date[], vals double precision[]) language sql stable as $$
  select t.series_id, array_agg(t.date order by t.date), array_agg(t.value order by t.date)
  from (
    select distinct on (o.series_id, o.date) o.series_id, o.date, o.value
    from contagion_observations o
    where o.series_id = any (p_series) and o.date >= p_from
      and (p_as_of is null or (o.date <= p_as_of and o.released_at <= p_as_of))
    order by o.series_id, o.date, o.id desc
  ) t
  group by t.series_id
$$;

-- Newest observation and last job result per series, for the Data health view.
create or replace function contagion_health()
returns table (series_id text, first_date date, latest_date date, latest_value double precision, row_count bigint, last_run timestamptz, last_status text, last_error text)
language sql stable as $$
  with o as (
    select distinct on (x.series_id) x.series_id, x.date, x.value from contagion_observations x order by x.series_id, x.date desc, x.id desc
  ), c as (
    select x.series_id, min(x.date) as first_date, count(*) as n from contagion_observations x group by x.series_id
  ), j as (
    select distinct on (x.series_id) x.series_id, x.created_at, x.status, x.error from contagion_job_log x order by x.series_id, x.id desc
  )
  select coalesce(o.series_id, j.series_id), c.first_date, o.date, o.value, coalesce(c.n, 0), j.created_at, j.status, j.error
  from o full join j on j.series_id = o.series_id left join c on c.series_id = o.series_id
$$;

alter table contagion_observations enable row level security;
alter table contagion_states       enable row level security;
alter table contagion_events       enable row level security;
alter table contagion_annotations  enable row level security;
alter table contagion_briefings    enable row level security;
alter table contagion_job_log      enable row level security;

revoke all on contagion_observations, contagion_states, contagion_events, contagion_annotations, contagion_briefings, contagion_job_log from anon, authenticated, service_role;
grant select, insert on contagion_observations, contagion_events, contagion_briefings, contagion_job_log to service_role;
grant select, insert, update on contagion_states, contagion_annotations to service_role;
revoke all on function contagion_history(text[], date, date), contagion_health() from public, anon, authenticated;
grant execute on function contagion_history(text[], date, date), contagion_health() to service_role;

commit;

notify pgrst, 'reload schema';
