alter table public.projects
  drop constraint if exists projects_cloud_focus_check;

alter table public.projects
  add constraint projects_cloud_focus_check
  check (cloud_focus in ('aws', 'azure', 'gcp', 'multi'));
