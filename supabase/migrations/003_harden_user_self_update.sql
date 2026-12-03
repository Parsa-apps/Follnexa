-- Harden user self-update: prevent users from escalating role/status/points.
-- RLS cannot restrict columns; use a trigger as defense-in-depth.

create or replace function public.prevent_privileged_self_update()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  actor uuid := auth.uid();
  actor_is_admin boolean := public.is_admin(actor);
begin
  if actor_is_admin then
    return new;
  end if;

  -- Non-admin users may only update their own profile fields.
  if new.id <> old.id
     or new.email is distinct from old.email
     or new.password_hash is distinct from old.password_hash
     or new.role is distinct from old.role
     or new.status is distinct from old.status
     or new.points_balance is distinct from old.points_balance
     or new.referral_code is distinct from old.referral_code
     or new.referred_by is distinct from old.referred_by
     or new.signup_ip is distinct from old.signup_ip
     or new.created_at is distinct from old.created_at
  then
    raise exception 'forbidden_profile_update';
  end if;

  return new;
end;
$$;

drop trigger if exists trg_users_prevent_privileged_self_update on public.users;
create trigger trg_users_prevent_privileged_self_update
before update on public.users
for each row execute function public.prevent_privileged_self_update();
