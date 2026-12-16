-- Only database operators can designate a platform administrator.
create table montai_private.platform_admins(
 user_id uuid primary key references auth.users(id) on delete cascade
);
revoke all on montai_private.platform_admins from public,anon,authenticated;
create function montai_private.sync_platform_access() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if tg_table_name='restaurants' then
  insert into public.memberships(user_id,restaurant_id,role)
   select user_id,new.id,'owner' from montai_private.platform_admins;
 elsif tg_op='DELETE' then
  delete from public.memberships where user_id=old.user_id and role='owner';
 else
  insert into public.memberships(user_id,restaurant_id,role)
   select new.user_id,id,'owner' from public.restaurants
   on conflict(user_id,restaurant_id) do update set role='owner';
 end if;
 return null;
end $$;
revoke all on function montai_private.sync_platform_access() from public,anon,authenticated;
create trigger new_store_admin after insert on public.restaurants for each row execute function montai_private.sync_platform_access();
create trigger sync_admin after insert or delete on montai_private.platform_admins for each row execute function montai_private.sync_platform_access();
