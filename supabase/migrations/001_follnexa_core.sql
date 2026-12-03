-- Follnexa core schema — PostgreSQL / Supabase production variant.
-- Mirrors apps/web/db/migrations/001_init.sql (SQLite) for hosted Postgres.
-- Supabase conventions: tables in public schema, RLS enabled on user-owned tables.

create extension if not exists "pgcrypto";

create table if not exists public.schema_migrations (
  version text primary key,
  applied_at timestamptz not null default now()
);

create table if not exists public.users (
  id uuid primary key default gen_random_uuid(),
  email citext not null unique,
  password_hash text not null,
  name text not null,
  role text not null default 'member' check (role in ('member', 'creator', 'admin')),
  status text not null default 'active' check (status in ('active', 'suspended', 'deleted')),
  email_verified_at timestamptz,
  avatar_url text,
  bio text,
  city text,
  points_balance integer not null default 0 check (points_balance >= 0),
  referral_code text not null unique,
  referred_by uuid references public.users (id),
  signup_ip text,
  last_login_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_users_role on public.users (role);
create index if not exists idx_users_status on public.users (status);
create index if not exists idx_users_referred_by on public.users (referred_by);

create table if not exists public.sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users (id) on delete cascade,
  token_hash text not null unique,
  expires_at timestamptz not null,
  revoked_at timestamptz,
  ip text,
  user_agent text,
  created_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now()
);

create index if not exists idx_sessions_user on public.sessions (user_id, expires_at);

create table if not exists public.email_tokens (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users (id) on delete cascade,
  token_hash text not null unique,
  kind text not null check (kind in ('verify', 'reset')),
  expires_at timestamptz not null,
  used_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists idx_email_tokens_user on public.email_tokens (user_id, kind);

create table if not exists public.dev_outbox (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users (id) on delete cascade,
  kind text not null,
  link text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.services (
  id uuid primary key default gen_random_uuid(),
  seller_id uuid not null references public.users (id) on delete cascade,
  title text not null,
  title_fa text not null,
  description text not null,
  description_fa text not null,
  category text not null check (category in ('content-strategy', 'design', 'video', 'copywriting', 'campaign', 'analytics', 'consulting', 'partnership')),
  price_points integer not null check (price_points >= 50 and price_points <= 50000),
  delivery_days integer not null check (delivery_days >= 1 and delivery_days <= 60),
  status text not null default 'active' check (status in ('draft', 'active', 'paused', 'removed')),
  cover_color text not null default '#0FA37F',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_services_status_category on public.services (status, category);
create index if not exists idx_services_seller on public.services (seller_id);

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  service_id uuid not null references public.services (id),
  buyer_id uuid not null references public.users (id),
  seller_id uuid not null references public.users (id),
  status text not null default 'pending' check (status in ('pending', 'in_progress', 'delivered', 'completed', 'cancelled', 'disputed')),
  price_points integer not null check (price_points > 0),
  fee_points integer not null default 0 check (fee_points >= 0),
  seller_earnings integer not null default 0 check (seller_earnings >= 0),
  brief text not null,
  deadline timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  completed_at timestamptz,
  cancelled_at timestamptz,
  constraint orders_buyer_seller_check check (buyer_id <> seller_id)
);

create index if not exists idx_orders_buyer on public.orders (buyer_id, created_at desc);
create index if not exists idx_orders_seller on public.orders (seller_id, created_at desc);
create index if not exists idx_orders_status on public.orders (status);

create table if not exists public.order_events (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete cascade,
  actor_id uuid not null references public.users (id),
  from_status text not null,
  to_status text not null,
  note text,
  created_at timestamptz not null default now()
);

create index if not exists idx_order_events_order on public.order_events (order_id, created_at);

create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null unique references public.orders (id) on delete cascade,
  author_id uuid not null references public.users (id),
  rating integer not null check (rating between 1 and 5),
  comment text not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_reviews_author on public.reviews (author_id);

create table if not exists public.disputes (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id),
  opened_by uuid not null references public.users (id),
  reason text not null,
  status text not null default 'open' check (status in ('open', 'resolved_refund', 'resolved_release', 'rejected')),
  resolution text,
  resolved_by uuid references public.users (id),
  created_at timestamptz not null default now(),
  resolved_at timestamptz
);

create index if not exists idx_disputes_status on public.disputes (status);

create table if not exists public.transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users (id),
  amount integer not null check (amount <> 0),
  type text not null check (type in ('signup_bonus', 'referral_bonus', 'referral_join', 'order_spend', 'order_earning', 'refund', 'admin_adjustment', 'campaign_escrow', 'campaign_reward')),
  reference_type text,
  reference_id text,
  description text not null,
  balance_after integer not null check (balance_after >= 0),
  idempotency_key text not null unique,
  created_by uuid references public.users (id),
  created_at timestamptz not null default now()
);

create index if not exists idx_transactions_user on public.transactions (user_id, created_at desc);
create index if not exists idx_transactions_type on public.transactions (type);
create index if not exists idx_transactions_ref on public.transactions (reference_type, reference_id);

create table if not exists public.referrals (
  id uuid primary key default gen_random_uuid(),
  referrer_id uuid not null references public.users (id),
  referred_id uuid not null unique references public.users (id),
  code text not null,
  status text not null default 'pending' check (status in ('pending', 'rewarded', 'flagged', 'void')),
  reward_referrer integer not null default 0,
  reward_referred integer not null default 0,
  ip text,
  flagged_reason text,
  created_at timestamptz not null default now(),
  rewarded_at timestamptz,
  constraint referrals_pair_check check (referrer_id <> referred_id)
);

create index if not exists idx_referrals_referrer on public.referrals (referrer_id);

create table if not exists public.creator_profiles (
  user_id uuid primary key references public.users (id) on delete cascade,
  headline text not null,
  bio text not null,
  categories text not null,
  portfolio text not null default '[]',
  followers_range text not null,
  engagement_rate double precision not null default 0 check (engagement_rate >= 0 and engagement_rate <= 100),
  verified boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.campaigns (
  id uuid primary key default gen_random_uuid(),
  brand_id uuid not null references public.users (id),
  title text not null,
  description text not null,
  category text not null check (category in ('content-strategy', 'design', 'video', 'copywriting', 'campaign', 'analytics', 'consulting', 'partnership')),
  budget_points integer not null check (budget_points >= 100),
  status text not null default 'open' check (status in ('draft', 'open', 'in_progress', 'completed', 'cancelled', 'removed')),
  deadline timestamptz,
  requirements text not null,
  escrow_points integer not null default 0 check (escrow_points >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_campaigns_status on public.campaigns (status, created_at desc);
create index if not exists idx_campaigns_brand on public.campaigns (brand_id);

create table if not exists public.campaign_applications (
  id uuid primary key default gen_random_uuid(),
  campaign_id uuid not null references public.campaigns (id) on delete cascade,
  creator_id uuid not null references public.users (id) on delete cascade,
  message text not null,
  status text not null default 'pending' check (status in ('pending', 'accepted', 'rejected', 'withdrawn')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (campaign_id, creator_id)
);

create index if not exists idx_campaign_apps_creator on public.campaign_applications (creator_id);

create table if not exists public.campaign_updates (
  id uuid primary key default gen_random_uuid(),
  campaign_id uuid not null references public.campaigns (id) on delete cascade,
  author_id uuid not null references public.users (id),
  note text not null,
  progress integer not null check (progress between 0 and 100),
  created_at timestamptz not null default now()
);

create table if not exists public.content_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users (id) on delete cascade,
  title text not null,
  body text not null default '',
  hashtags text not null default '',
  status text not null default 'draft' check (status in ('draft', 'scheduled', 'published', 'archived')),
  scheduled_for timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_content_user on public.content_items (user_id, created_at desc);

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users (id) on delete cascade,
  type text not null,
  title text not null,
  body text not null,
  href text,
  read_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists idx_notifications_user on public.notifications (user_id, created_at desc);

create table if not exists public.notification_preferences (
  user_id uuid primary key references public.users (id) on delete cascade,
  orders boolean not null default true,
  campaigns boolean not null default true,
  marketing boolean not null default false,
  account boolean not null default true
);

create table if not exists public.settings (
  key text primary key,
  value text not null,
  updated_at timestamptz not null default now()
);

create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.users (id),
  action text not null,
  entity text not null,
  entity_id uuid,
  metadata jsonb,
  ip text,
  created_at timestamptz not null default now()
);

create index if not exists idx_audit_created on public.audit_logs (created_at desc);
create index if not exists idx_audit_actor on public.audit_logs (actor_id);

create table if not exists public.security_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.users (id),
  type text not null,
  severity text not null check (severity in ('low', 'medium', 'high', 'critical')),
  ip text,
  user_agent text,
  metadata jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_security_events_created on public.security_events (created_at desc);

create table if not exists public.rate_limits (
  key text not null,
  window_start integer not null,
  count integer not null default 0,
  primary key (key, window_start)
);

-- Row Level Security: users may only read/own their own rows; service writes go
-- through server-side functions with the service role (which bypasses RLS).
alter table public.users enable row level security;
alter table public.sessions enable row level security;
alter table public.email_tokens enable row level security;
alter table public.transactions enable row level security;
alter table public.referrals enable row level security;
alter table public.notification_preferences enable row level security;
alter table public.notifications enable row level security;
alter table public.audit_logs enable row level security;
alter table public.security_events enable row level security;
alter table public.content_items enable row level security;
alter table public.campaign_applications enable row level security;

-- Placeholder policy per user-owned table (auth.uid() based). Replace with the
-- final Supabase Auth integration when going live.
drop policy if exists "users_self_select" on public.users;
create policy "users_self_select"
  on public.users for select
  using (auth.uid() = id);

