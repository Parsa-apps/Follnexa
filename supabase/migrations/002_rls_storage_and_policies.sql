-- Follnexa Supabase hardening: RLS policies, storage, and helper functions.
-- This migration assumes 001_follnexa_core.sql has been applied.

-- updated_at helper
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- Apply updated_at triggers where relevant
do $$ begin
  if not exists (select 1 from pg_trigger where tgname = 'trg_users_updated_at') then
    create trigger trg_users_updated_at before update on public.users for each row execute function public.set_updated_at();
  end if;
  if not exists (select 1 from pg_trigger where tgname = 'trg_services_updated_at') then
    create trigger trg_services_updated_at before update on public.services for each row execute function public.set_updated_at();
  end if;
  if not exists (select 1 from pg_trigger where tgname = 'trg_orders_updated_at') then
    create trigger trg_orders_updated_at before update on public.orders for each row execute function public.set_updated_at();
  end if;
  if not exists (select 1 from pg_trigger where tgname = 'trg_campaigns_updated_at') then
    create trigger trg_campaigns_updated_at before update on public.campaigns for each row execute function public.set_updated_at();
  end if;
  if not exists (select 1 from pg_trigger where tgname = 'trg_campaign_apps_updated_at') then
    create trigger trg_campaign_apps_updated_at before update on public.campaign_applications for each row execute function public.set_updated_at();
  end if;
  if not exists (select 1 from pg_trigger where tgname = 'trg_content_updated_at') then
    create trigger trg_content_updated_at before update on public.content_items for each row execute function public.set_updated_at();
  end if;
end $$;

-- Helper: is_admin()
create or replace function public.is_admin(uid uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.users u where u.id = uid and u.role = 'admin' and u.status = 'active'
  );
$$;

-- USERS
drop policy if exists "users_self_select" on public.users;
create policy "users_self_select" on public.users
  for select using (auth.uid() = id or public.is_admin(auth.uid()));

drop policy if exists "users_self_update" on public.users;
create policy "users_self_update" on public.users
  for update using (auth.uid() = id or public.is_admin(auth.uid()))
  with check (auth.uid() = id or public.is_admin(auth.uid()));

-- Public profile fields can be read through views/API; direct table access limited.
-- SERVICES: publicly readable when active; seller/admin manage.
alter table public.services enable row level security;
drop policy if exists "services_public_read" on public.services;
create policy "services_public_read" on public.services
  for select using (status = 'active' or seller_id = auth.uid() or public.is_admin(auth.uid()));
drop policy if exists "services_seller_insert" on public.services;
create policy "services_seller_insert" on public.services
  for insert with check (seller_id = auth.uid() or public.is_admin(auth.uid()));
drop policy if exists "services_seller_update" on public.services;
create policy "services_seller_update" on public.services
  for update using (seller_id = auth.uid() or public.is_admin(auth.uid()))
  with check (seller_id = auth.uid() or public.is_admin(auth.uid()));

-- ORDERS
alter table public.orders enable row level security;
drop policy if exists "orders_participant_read" on public.orders;
create policy "orders_participant_read" on public.orders
  for select using (buyer_id = auth.uid() or seller_id = auth.uid() or public.is_admin(auth.uid()));
drop policy if exists "orders_buyer_insert" on public.orders;
create policy "orders_buyer_insert" on public.orders
  for insert with check (buyer_id = auth.uid());

-- ORDER EVENTS / REVIEWS / DISPUTES
alter table public.order_events enable row level security;
drop policy if exists "order_events_participant_read" on public.order_events;
create policy "order_events_participant_read" on public.order_events
  for select using (
    exists (select 1 from public.orders o where o.id = order_id and (o.buyer_id = auth.uid() or o.seller_id = auth.uid()))
    or public.is_admin(auth.uid())
  );

alter table public.reviews enable row level security;
drop policy if exists "reviews_public_read" on public.reviews;
create policy "reviews_public_read" on public.reviews for select using (true);
drop policy if exists "reviews_author_insert" on public.reviews;
create policy "reviews_author_insert" on public.reviews
  for insert with check (author_id = auth.uid());

alter table public.disputes enable row level security;
drop policy if exists "disputes_participant_read" on public.disputes;
create policy "disputes_participant_read" on public.disputes
  for select using (
    exists (select 1 from public.orders o where o.id = order_id and (o.buyer_id = auth.uid() or o.seller_id = auth.uid()))
    or public.is_admin(auth.uid())
  );

-- TRANSACTIONS: owner or admin read only; writes via service role/server functions.
drop policy if exists "transactions_owner_read" on public.transactions;
create policy "transactions_owner_read" on public.transactions
  for select using (user_id = auth.uid() or public.is_admin(auth.uid()));

-- REFERRALS
drop policy if exists "referrals_owner_read" on public.referrals;
create policy "referrals_owner_read" on public.referrals
  for select using (referrer_id = auth.uid() or referred_id = auth.uid() or public.is_admin(auth.uid()));

-- CAMPAIGNS
alter table public.campaigns enable row level security;
drop policy if exists "campaigns_public_read" on public.campaigns;
create policy "campaigns_public_read" on public.campaigns
  for select using (status in ('open','in_progress','completed') or brand_id = auth.uid() or public.is_admin(auth.uid()));
drop policy if exists "campaigns_brand_write" on public.campaigns;
create policy "campaigns_brand_write" on public.campaigns
  for insert with check (brand_id = auth.uid() or public.is_admin(auth.uid()));
drop policy if exists "campaigns_brand_update" on public.campaigns;
create policy "campaigns_brand_update" on public.campaigns
  for update using (brand_id = auth.uid() or public.is_admin(auth.uid()))
  with check (brand_id = auth.uid() or public.is_admin(auth.uid()));

-- CAMPAIGN APPLICATIONS
drop policy if exists "campaign_apps_read" on public.campaign_applications;
create policy "campaign_apps_read" on public.campaign_applications
  for select using (
    creator_id = auth.uid()
    or exists (select 1 from public.campaigns c where c.id = campaign_id and c.brand_id = auth.uid())
    or public.is_admin(auth.uid())
  );
drop policy if exists "campaign_apps_insert" on public.campaign_applications;
create policy "campaign_apps_insert" on public.campaign_applications
  for insert with check (creator_id = auth.uid());
drop policy if exists "campaign_apps_update" on public.campaign_applications;
create policy "campaign_apps_update" on public.campaign_applications
  for update using (
    creator_id = auth.uid()
    or exists (select 1 from public.campaigns c where c.id = campaign_id and c.brand_id = auth.uid())
    or public.is_admin(auth.uid())
  );

alter table public.campaign_updates enable row level security;
drop policy if exists "campaign_updates_read" on public.campaign_updates;
create policy "campaign_updates_read" on public.campaign_updates for select using (true);

-- CONTENT ITEMS
drop policy if exists "content_owner_all" on public.content_items;
create policy "content_owner_all" on public.content_items
  for all using (user_id = auth.uid() or public.is_admin(auth.uid()))
  with check (user_id = auth.uid() or public.is_admin(auth.uid()));

-- NOTIFICATIONS & PREFERENCES
drop policy if exists "notifications_owner_read" on public.notifications;
create policy "notifications_owner_read" on public.notifications
  for select using (user_id = auth.uid() or public.is_admin(auth.uid()));
drop policy if exists "notifications_owner_update" on public.notifications;
create policy "notifications_owner_update" on public.notifications
  for update using (user_id = auth.uid() or public.is_admin(auth.uid()));

drop policy if exists "notif_prefs_owner_all" on public.notification_preferences;
create policy "notif_prefs_owner_all" on public.notification_preferences
  for all using (user_id = auth.uid() or public.is_admin(auth.uid()))
  with check (user_id = auth.uid() or public.is_admin(auth.uid()));

-- SESSIONS/EMAIL TOKENS: server only (no client policy). Admin read for audit.
drop policy if exists "sessions_owner_read" on public.sessions;
create policy "sessions_owner_read" on public.sessions
  for select using (user_id = auth.uid() or public.is_admin(auth.uid()));
drop policy if exists "email_tokens_none" on public.email_tokens;
create policy "email_tokens_none" on public.email_tokens for select using (public.is_admin(auth.uid()));

-- AUDIT/SECURITY: admin read only
drop policy if exists "audit_admin_read" on public.audit_logs;
create policy "audit_admin_read" on public.audit_logs for select using (public.is_admin(auth.uid()));
drop policy if exists "security_admin_read" on public.security_events;
create policy "security_admin_read" on public.security_events for select using (public.is_admin(auth.uid()));

-- SETTINGS: public read, admin write
alter table public.settings enable row level security;
drop policy if exists "settings_public_read" on public.settings;
create policy "settings_public_read" on public.settings for select using (true);
drop policy if exists "settings_admin_write" on public.settings;
create policy "settings_admin_write" on public.settings for all using (public.is_admin(auth.uid())) with check (public.is_admin(auth.uid()));

-- CREATOR PROFILES public read
alter table public.creator_profiles enable row level security;
drop policy if exists "creator_profiles_public_read" on public.creator_profiles;
create policy "creator_profiles_public_read" on public.creator_profiles for select using (true);
drop policy if exists "creator_profiles_owner_write" on public.creator_profiles;
create policy "creator_profiles_owner_write" on public.creator_profiles
  for all using (user_id = auth.uid() or public.is_admin(auth.uid()))
  with check (user_id = auth.uid() or public.is_admin(auth.uid()));

-- STORAGE
insert into storage.buckets (id, name, public)
values ('avatars', 'avatars', true)
on conflict (id) do nothing;

insert into storage.buckets (id, name, public)
values ('portfolio', 'portfolio', true)
on conflict (id) do nothing;

-- Storage policies (Supabase storage.objects)
drop policy if exists "avatars_public_read" on storage.objects;
create policy "avatars_public_read" on storage.objects
  for select using (bucket_id in ('avatars', 'portfolio'));

drop policy if exists "avatars_owner_insert" on storage.objects;
create policy "avatars_owner_insert" on storage.objects
  for insert with check (
    bucket_id in ('avatars', 'portfolio')
    and auth.uid()::text = (storage.foldername(name))[1]
  );

drop policy if exists "avatars_owner_update" on storage.objects;
create policy "avatars_owner_update" on storage.objects
  for update using (
    bucket_id in ('avatars', 'portfolio')
    and auth.uid()::text = (storage.foldername(name))[1]
  );

drop policy if exists "avatars_owner_delete" on storage.objects;
create policy "avatars_owner_delete" on storage.objects
  for delete using (
    bucket_id in ('avatars', 'portfolio')
    and auth.uid()::text = (storage.foldername(name))[1]
  );
