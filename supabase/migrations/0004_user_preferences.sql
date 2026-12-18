-- 0004_user_preferences.sql
-- Preferências de interface por usuário (etapa 2: modelo de dados).

create table if not exists public.user_preferences (
  owner_id uuid primary key references auth.users (id) on delete cascade,
  theme text not null default 'system',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint user_preferences_theme_check check (theme in ('light', 'dark', 'system'))
);

alter table public.user_preferences enable row level security;
alter table public.user_preferences force row level security;

drop policy if exists "owner manages own preferences" on public.user_preferences;
create policy "owner manages own preferences"
  on public.user_preferences
  for all
  to authenticated
  using (owner_id = auth.uid())
  with check (owner_id = auth.uid());

drop trigger if exists user_preferences_01_enforce_owner on public.user_preferences;
create trigger user_preferences_01_enforce_owner
  before insert or update of owner_id on public.user_preferences
  for each row execute function public.enforce_owner();

drop trigger if exists user_preferences_99_set_updated_at on public.user_preferences;
create trigger user_preferences_99_set_updated_at
  before update on public.user_preferences
  for each row execute function public.set_updated_at();
