-- Distributed rate-limit table and atomic RPC helpers for Orteca API endpoints.
-- Locked down via RLS and explicit REVOKE so only service_role (server backend) can access it.

create table if not exists public.orteca_rate_limits (
  bucket_key text primary key,
  hit_count integer not null default 1 check (hit_count >= 0),
  reset_at timestamptz not null
);

create index if not exists idx_orteca_rate_limits_reset_at
  on public.orteca_rate_limits (reset_at);

alter table public.orteca_rate_limits enable row level security;

create or replace function public.orteca_hit_rate_limit(
  p_key text,
  p_limit integer,
  p_window_seconds integer
)
returns table (
  allowed boolean,
  current_count integer,
  retry_after_seconds integer
)
language plpgsql
security definer
set search_path = 'public', 'pg_temp'
as $$
declare
  v_count integer;
  v_reset_at timestamptz;
  v_window integer := greatest(1, coalesce(p_window_seconds, 60));
  v_limit integer := greatest(1, coalesce(p_limit, 1));
begin
  insert into public.orteca_rate_limits (bucket_key, hit_count, reset_at)
  values (p_key, 1, now() + make_interval(secs => v_window))
  on conflict (bucket_key) do update
  set
    hit_count = case
      when public.orteca_rate_limits.reset_at <= now() then 1
      else public.orteca_rate_limits.hit_count + 1
    end,
    reset_at = case
      when public.orteca_rate_limits.reset_at <= now()
        then now() + make_interval(secs => v_window)
      else public.orteca_rate_limits.reset_at
    end
  returning hit_count, reset_at into v_count, v_reset_at;

  if v_count = 1 then
    delete from public.orteca_rate_limits
    where reset_at < now() - interval '1 hour';
  end if;

  return query
  select
    (v_count <= v_limit),
    v_count,
    greatest(1, ceil(extract(epoch from (v_reset_at - now())))::integer);
end;
$$;

create or replace function public.orteca_peek_rate_limit(
  p_key text,
  p_limit integer
)
returns table (
  allowed boolean,
  current_count integer,
  retry_after_seconds integer
)
language plpgsql
security definer
set search_path = 'public', 'pg_temp'
as $$
declare
  v_count integer;
  v_reset_at timestamptz;
  v_limit integer := greatest(1, coalesce(p_limit, 1));
begin
  select r.hit_count, r.reset_at
  into v_count, v_reset_at
  from public.orteca_rate_limits r
  where r.bucket_key = p_key
    and r.reset_at > now();

  if not found then
    return query select true, 0, 0;
    return;
  end if;

  return query
  select
    (v_count < v_limit),
    v_count,
    greatest(1, ceil(extract(epoch from (v_reset_at - now())))::integer);
end;
$$;

create or replace function public.orteca_reset_rate_limit(
  p_key text
)
returns void
language plpgsql
security definer
set search_path = 'public', 'pg_temp'
as $$
begin
  delete from public.orteca_rate_limits
  where bucket_key = p_key;
end;
$$;

revoke all on table public.orteca_rate_limits from public, anon, authenticated;
revoke all on function public.orteca_hit_rate_limit(text, integer, integer) from public, anon, authenticated;
revoke all on function public.orteca_peek_rate_limit(text, integer) from public, anon, authenticated;
revoke all on function public.orteca_reset_rate_limit(text) from public, anon, authenticated;

grant select, insert, update, delete on table public.orteca_rate_limits to service_role;
grant execute on function public.orteca_hit_rate_limit(text, integer, integer) to service_role;
grant execute on function public.orteca_peek_rate_limit(text, integer) to service_role;
grant execute on function public.orteca_reset_rate_limit(text) to service_role;
