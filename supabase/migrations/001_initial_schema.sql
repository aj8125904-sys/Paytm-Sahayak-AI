-- Rakshak AI — Initial Production Schema with Row Level Security (RLS)
-- Apply via Supabase SQL Editor or CLI when live Supabase credentials are configured.

create extension if not exists "pgcrypto";

-- 1. User Profiles
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null,
  masked_phone text not null,
  upi_handle text,
  role text not null default 'customer' check (role in ('customer', 'merchant')),
  theme text not null default 'light' check (theme in ('light', 'dark')),
  created_at timestamptz not null default now()
);
alter table public.profiles enable row level security;
create policy "profiles_self_select" on public.profiles for select using (auth.uid() = id);
create policy "profiles_self_update" on public.profiles for update using (auth.uid() = id);

-- 2. Protected Consent Ledger (append-only audit trail; never cleared by activity clear)
create table if not exists public.consent_ledger (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  consent_key text not null,
  label text not null,
  granted boolean not null,
  recorded_at timestamptz not null default now()
);
create index if not exists idx_consent_ledger_user on public.consent_ledger(user_id, recorded_at desc);
alter table public.consent_ledger enable row level security;
create policy "consent_self_select" on public.consent_ledger for select using (auth.uid() = user_id);
create policy "consent_self_insert" on public.consent_ledger for insert with check (auth.uid() = user_id);

-- 3. Activity Logs
create table if not exists public.activity_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  category text not null,
  title text not null,
  summary text not null,
  status text not null check (status in ('safe', 'warning', 'high_risk', 'info', 'completed')),
  risk_score int check (risk_score is null or (risk_score >= 0 and risk_score <= 100)),
  created_at timestamptz not null default now()
);
create index if not exists idx_activity_user_created on public.activity_logs(user_id, created_at desc);
alter table public.activity_logs enable row level security;
create policy "activity_self_all" on public.activity_logs for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- 4. Reminders
create table if not exists public.reminders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  due_date date not null,
  amount_paise bigint check (amount_paise is null or amount_paise >= 0),
  category text not null,
  created_at timestamptz not null default now()
);
alter table public.reminders enable row level security;
create policy "reminders_self_all" on public.reminders for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- 5. Saved Scanned Documents
create table if not exists public.saved_documents (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  file_name text not null,
  upi_id text,
  amount_paise bigint,
  tamper_warning text,
  created_at timestamptz not null default now()
);
alter table public.saved_documents enable row level security;
create policy "docs_self_all" on public.saved_documents for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- 6. Ask Rakshak Conversations & Messages
create table if not exists public.conversations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  updated_at timestamptz not null default now()
);
alter table public.conversations enable row level security;
create policy "conv_self_all" on public.conversations for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create table if not exists public.conversation_messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null check (role in ('user', 'assistant')),
  body text not null,
  language text,
  provider text,
  created_at timestamptz not null default now()
);
alter table public.conversation_messages enable row level security;
create policy "conv_msg_self_all" on public.conversation_messages for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- 7. Practice Transactions (strictly NO UPI PIN column!)
create table if not exists public.practice_transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  reference_utr text not null,
  payee_name text not null,
  bank_verified_name text not null,
  upi_id text not null,
  amount_paise bigint not null check (amount_paise > 0),
  fee_paise bigint not null default 0 check (fee_paise >= 0),
  channel text not null check (channel in ('P2P', 'P2M')),
  risk_score int not null check (risk_score >= 0 and risk_score <= 100),
  risk_level text not null check (risk_level in ('LOW', 'MEDIUM', 'HIGH')),
  note text,
  created_at timestamptz not null default now()
);
alter table public.practice_transactions enable row level security;
create policy "prac_tx_self_all" on public.practice_transactions for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- 8. Disputes (draft evidence packs only)
create table if not exists public.disputes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  reference_id text not null,
  utr text not null,
  payee_name text not null,
  amount_paise bigint not null check (amount_paise > 0),
  reason text not null,
  evidence_summary text not null,
  status text not null default 'EVIDENCE_READY',
  created_at timestamptz not null default now()
);
alter table public.disputes enable row level security;
create policy "disputes_self_all" on public.disputes for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- 9. Learning Progress & Achievements
create table if not exists public.learning_progress (
  user_id uuid primary key references auth.users(id) on delete cascade,
  completed_quiz_ids text[] not null default '{}',
  best_score_percent int not null default 0 check (best_score_percent >= 0 and best_score_percent <= 100),
  total_attempts int not null default 0,
  last_completed_at timestamptz
);
alter table public.learning_progress enable row level security;
create policy "learning_self_all" on public.learning_progress for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create table if not exists public.achievements (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  achievement_key text not null,
  title text not null,
  unlocked_at timestamptz not null default now(),
  unique(user_id, achievement_key)
);
alter table public.achievements enable row level security;
create policy "achievements_self_all" on public.achievements for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
