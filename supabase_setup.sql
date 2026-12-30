-- Electrical Work Monitor: run this entire script in Supabase > SQL Editor.
-- All signed-in team members can read/write. Do not enable public/anonymous access.

create extension if not exists pgcrypto;

create table if not exists public.complaints (
  id uuid primary key default gen_random_uuid(),
  complaint_no text unique,
  customer_name text not null,
  consumer_no text,
  phone text,
  received_date date not null default current_date,
  description text not null,
  assigned_to text,
  stage text not null default 'New Complaint',
  status text not null default 'New',
  next_action text,
  remarks text,
  created_by uuid references auth.users(id),
  updated_by uuid references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create sequence if not exists public.complaint_number_seq start 1;

create or replace function public.set_complaint_fields()
returns trigger language plpgsql as $$
begin
  if tg_op = 'INSERT' and new.complaint_no is null then
    new.complaint_no := 'CMP-' || lpad(nextval('public.complaint_number_seq')::text, 5, '0');
  end if;
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists trg_set_complaint_fields on public.complaints;
create trigger trg_set_complaint_fields before insert or update on public.complaints
for each row execute function public.set_complaint_fields();

create table if not exists public.daily_tasks (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  work_date date not null default current_date,
  assigned_to text,
  status text not null default 'Pending',
  remarks text,
  created_by uuid references auth.users(id),
  updated_by uuid references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create or replace function public.set_task_updated_at()
returns trigger language plpgsql as $$
begin new.updated_at := now(); return new; end;
$$;
drop trigger if exists trg_task_updated_at on public.daily_tasks;
create trigger trg_task_updated_at before update on public.daily_tasks
for each row execute function public.set_task_updated_at();

create table if not exists public.complaint_history (
  id uuid primary key default gen_random_uuid(),
  complaint_id uuid,
  complaint_no text,
  customer_name text,
  change_summary text,
  changed_by uuid,
  changed_by_email text,
  changed_at timestamptz not null default now()
);

create or replace function public.log_complaint_change()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  summary text;
  actor uuid;
  actor_email text;
begin
  actor := coalesce(new.updated_by, new.created_by, auth.uid());
  select email into actor_email from auth.users where id = actor;
  if tg_op = 'INSERT' then
    summary := 'નવી ફરિયાદ નોંધાઈ · Status: ' || coalesce(new.status,'');
  else
    summary := 'ફરિયાદ Update · Stage: ' || coalesce(old.stage,'') || ' → ' || coalesce(new.stage,'')
      || ' · Status: ' || coalesce(old.status,'') || ' → ' || coalesce(new.status,'')
      || ' · Forward to: ' || coalesce(new.assigned_to,'—');
  end if;
  insert into public.complaint_history(complaint_id,complaint_no,customer_name,change_summary,changed_by,changed_by_email)
  values(new.id,new.complaint_no,new.customer_name,summary,actor,actor_email);
  return new;
end;
$$;
drop trigger if exists trg_complaint_history on public.complaints;
create trigger trg_complaint_history after insert or update on public.complaints
for each row execute function public.log_complaint_change();

alter table public.complaints enable row level security;
alter table public.daily_tasks enable row level security;
alter table public.complaint_history enable row level security;

drop policy if exists "Team can read complaints" on public.complaints;
create policy "Team can read complaints" on public.complaints for select to authenticated using (true);
drop policy if exists "Team can add complaints" on public.complaints;
create policy "Team can add complaints" on public.complaints for insert to authenticated with check (true);
drop policy if exists "Team can update complaints" on public.complaints;
create policy "Team can update complaints" on public.complaints for update to authenticated using (true) with check (true);

drop policy if exists "Team can read tasks" on public.daily_tasks;
create policy "Team can read tasks" on public.daily_tasks for select to authenticated using (true);
drop policy if exists "Team can add tasks" on public.daily_tasks;
create policy "Team can add tasks" on public.daily_tasks for insert to authenticated with check (true);
drop policy if exists "Team can update tasks" on public.daily_tasks;
create policy "Team can update tasks" on public.daily_tasks for update to authenticated using (true) with check (true);

drop policy if exists "Team can read complaint history" on public.complaint_history;
create policy "Team can read complaint history" on public.complaint_history for select to authenticated using (true);

-- NOTE: This starter app intentionally does not expose delete buttons.
-- Create the three team accounts in Supabase Authentication > Users.


-- Explicit table/sequence permissions for authenticated team members.
grant select, insert, update on public.complaints to authenticated;
grant select, insert, update on public.daily_tasks to authenticated;
grant select on public.complaint_history to authenticated;
grant usage, select on sequence public.complaint_number_seq to authenticated;
