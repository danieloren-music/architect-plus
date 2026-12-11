-- Architect+ schema. Run in the Supabase SQL editor (or `supabase db push`).
create extension if not exists pgcrypto;

create table public.projects (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name        text not null check (char_length(name) between 1 and 120),
  cloud_focus text not null default 'multi' check (cloud_focus in ('aws','azure','gcp','multi')),
  description text not null default '' check (char_length(description) <= 1000),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create table public.diagrams (
  id          uuid primary key default gen_random_uuid(),
  project_id  uuid not null references public.projects(id) on delete cascade,
  user_id     uuid not null default auth.uid() references auth.users(id) on delete cascade,
  title       text not null check (char_length(title) between 1 and 160),
  mode        text not null default 'manual' check (mode in ('manual','ai')),
  data        jsonb not null default '{"groups":[],"nodes":[],"edges":[],"notes":[],"assumptions":[]}'::jsonb,
  chat        jsonb not null default '[]'::jsonb,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

-- Metadata only; file bytes are parsed in memory and never stored.
create table public.diagram_files (
  id         uuid primary key default gen_random_uuid(),
  diagram_id uuid not null references public.diagrams(id) on delete cascade,
  user_id    uuid not null default auth.uid() references auth.users(id) on delete cascade,
  file_name  text not null check (char_length(file_name) <= 255),
  mime_type  text not null,
  size_bytes integer not null check (size_bytes >= 0),
  created_at timestamptz not null default now()
);

create index projects_user_idx on public.projects (user_id, updated_at desc);
create index diagrams_project_idx on public.diagrams (project_id, updated_at desc);
create index diagrams_user_idx on public.diagrams (user_id);
create index diagram_files_diagram_idx on public.diagram_files (diagram_id);

-- updated_at maintenance
create or replace function public.set_updated_at() returns trigger
language plpgsql as $$ begin new.updated_at = now(); return new; end; $$;

create trigger projects_set_updated before update on public.projects
  for each row execute function public.set_updated_at();
create trigger diagrams_set_updated before update on public.diagrams
  for each row execute function public.set_updated_at();

-- Bump the parent project whenever one of its diagrams changes.
create or replace function public.touch_project() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  update public.projects set updated_at = now()
  where id = coalesce(new.project_id, old.project_id);
  return null;
end; $$;

create trigger diagrams_touch_project after insert or update or delete on public.diagrams
  for each row execute function public.touch_project();

-- Row-Level Security
alter table public.projects      enable row level security;
alter table public.diagrams      enable row level security;
alter table public.diagram_files enable row level security;

create policy "projects_select_own" on public.projects for select using (user_id = auth.uid());
create policy "projects_insert_own" on public.projects for insert with check (user_id = auth.uid());
create policy "projects_update_own" on public.projects for update using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "projects_delete_own" on public.projects for delete using (user_id = auth.uid());

create policy "diagrams_select_own" on public.diagrams for select using (user_id = auth.uid());
create policy "diagrams_insert_own" on public.diagrams for insert with check (
  user_id = auth.uid()
  and exists (select 1 from public.projects p where p.id = project_id and p.user_id = auth.uid())
);
create policy "diagrams_update_own" on public.diagrams for update using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "diagrams_delete_own" on public.diagrams for delete using (user_id = auth.uid());

create policy "files_select_own" on public.diagram_files for select using (user_id = auth.uid());
create policy "files_insert_own" on public.diagram_files for insert with check (
  user_id = auth.uid()
  and exists (select 1 from public.diagrams d where d.id = diagram_id and d.user_id = auth.uid())
);
create policy "files_delete_own" on public.diagram_files for delete using (user_id = auth.uid());
