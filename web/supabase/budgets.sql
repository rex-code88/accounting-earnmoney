-- 若已執行過 schema.sql，請在 Supabase SQL Editor 執行此檔以新增 / 修正預算表
-- 本檔可重複執行（idempotent）：政策會先 drop 再重建，避免「已存在」而中斷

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

drop policy if exists "budgets_select_own" on public.budgets;
drop policy if exists "budgets_insert_own" on public.budgets;
drop policy if exists "budgets_update_own" on public.budgets;
drop policy if exists "budgets_delete_own" on public.budgets;

create policy "budgets_select_own"
  on public.budgets for select using (auth.uid() = user_id);

create policy "budgets_insert_own"
  on public.budgets for insert with check (auth.uid() = user_id);

create policy "budgets_update_own"
  on public.budgets for update using (auth.uid() = user_id);

create policy "budgets_delete_own"
  on public.budgets for delete using (auth.uid() = user_id);
