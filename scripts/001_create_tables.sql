-- Create profiles table
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  first_name text,
  last_name text,
  clinic_name text,
  created_at timestamp with time zone default now(),
  updated_at timestamp with time zone default now()
);

-- Create daily entries table
create table if not exists public.daily_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  entry_date date not null,
  total_cash_in decimal(10, 2) default 0,
  total_cash_out decimal(10, 2) default 0,
  total_card_in decimal(10, 2) default 0,
  total_card_out decimal(10, 2) default 0,
  notes text,
  created_at timestamp with time zone default now(),
  updated_at timestamp with time zone default now(),
  unique(user_id, entry_date)
);

-- Create transactions table
create table if not exists public.transactions (
  id uuid primary key default gen_random_uuid(),
  entry_id uuid not null references public.daily_entries(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  type text not null,
  payment_method text not null,
  amount decimal(10, 2) not null,
  description text,
  created_at timestamp with time zone default now()
);

-- Enable RLS
alter table public.profiles enable row level security;
alter table public.daily_entries enable row level security;
alter table public.transactions enable row level security;

-- RLS Policies for profiles
create policy "profiles_select_own"
  on public.profiles for select
  using (auth.uid() = id);

create policy "profiles_insert_own"
  on public.profiles for insert
  with check (auth.uid() = id);

create policy "profiles_update_own"
  on public.profiles for update
  using (auth.uid() = id);

-- RLS Policies for daily_entries
create policy "daily_entries_select_own"
  on public.daily_entries for select
  using (auth.uid() = user_id);

create policy "daily_entries_insert_own"
  on public.daily_entries for insert
  with check (auth.uid() = user_id);

create policy "daily_entries_update_own"
  on public.daily_entries for update
  using (auth.uid() = user_id);

create policy "daily_entries_delete_own"
  on public.daily_entries for delete
  using (auth.uid() = user_id);

-- RLS Policies for transactions
create policy "transactions_select_own"
  on public.transactions for select
  using (auth.uid() = user_id);

create policy "transactions_insert_own"
  on public.transactions for insert
  with check (auth.uid() = user_id);

create policy "transactions_update_own"
  on public.transactions for update
  using (auth.uid() = user_id);

create policy "transactions_delete_own"
  on public.transactions for delete
  using (auth.uid() = user_id);
