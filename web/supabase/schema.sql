-- 錢包日誌 · Supabase 資料表（在 SQL Editor 執行）

create table if not exists public.expenses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  date date not null,
  category text not null,
  sub_category text default '',
  amount numeric(12, 2) not null check (amount > 0),
  notes text default '',
  created_at timestamptz not null default now()
);

create index if not exists expenses_user_date_idx on public.expenses (user_id, date desc);

alter table public.expenses enable row level security;

create policy "expenses_select_own"
  on public.expenses for select
  using (auth.uid() = user_id);

create policy "expenses_insert_own"
  on public.expenses for insert
  with check (auth.uid() = user_id);

create policy "expenses_delete_own"
  on public.expenses for delete
  using (auth.uid() = user_id);

-- 月預算（每位使用者、每月、每分類一筆）
create table if not exists public.budgets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  month text not null,
  category text not null,
  amount numeric(12, 2) not null check (amount > 0),
  created_at timestamptz not null default now(),
  unique (user_id, month, category)
);

create index if not exists budgets_user_month_idx on public.budgets (user_id, month);

alter table public.budgets enable row level security;

create policy "budgets_select_own"
  on public.budgets for select using (auth.uid() = user_id);

create policy "budgets_insert_own"
  on public.budgets for insert with check (auth.uid() = user_id);

create policy "budgets_update_own"
  on public.budgets for update using (auth.uid() = user_id);

create policy "budgets_delete_own"
  on public.budgets for delete using (auth.uid() = user_id);
