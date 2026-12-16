-- Pending access is claimed only after Auth confirms the address.
create table montai_private.pending_staff(
 restaurant_id uuid references public.restaurants(id) on delete cascade,
 email text not null, role text not null check(role in ('manager','kitchen','cashier')),
 primary key(restaurant_id,email)
);
revoke all on montai_private.pending_staff from public,anon,authenticated;

create function montai_private.manage_store(p_store uuid,p_action text,p_data jsonb)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
 actor uuid:=auth.uid();
 platform boolean:=exists(select from montai_private.platform_admins where user_id=auth.uid());
 staff text;
 target uuid;
 mail text:=lower(trim(p_data->>'email'));
 assigned text:=p_data->>'role';
 title text:=trim(p_data->>'label');
 item_code text:=p_data->>'code';
 cat text:=p_data->>'category';
 image text:=p_data->>'image_key';
 kind text;
begin
 if actor is null then raise exception 'Forbidden'; end if;
 if p_action='access' then
  select lower(email) into mail from auth.users where id=actor and email_confirmed_at is not null;
  if not platform then
   with claimed as (delete from montai_private.pending_staff where email=mail returning *)
   insert into public.memberships(user_id,restaurant_id,role)
   select actor,restaurant_id,role from claimed on conflict do nothing;
  end if;
  return to_jsonb(platform);
 end if;
 select role into strict staff from public.memberships where restaurant_id=p_store and user_id=actor for share;
 if staff not in ('owner','manager') then raise exception 'Forbidden'; end if;
 if p_action='item' then
  if title is null or length(title) not between 1 and 90 or length(p_data->>'detail')>180 then raise exception 'Bad label'; end if;
  perform 1 from public.restaurants where id=p_store for update;
  if item_code is null then
   select c.kind into strict kind from public.categories c where c.restaurant_id=p_store and c.code=cat;
   if cat in ('base','top') then raise exception 'Paired bread only'; end if;
   if kind='layer' and not exists(select 1 from public.catalog_items i join public.categories c
    on c.restaurant_id=i.restaurant_id and c.code=i.category
    where i.restaurant_id=p_store and c.kind='layer' and i.image_key=image and i.category not in ('base','top'))
    then raise exception 'Unknown image'; end if;
   item_code:='custom_'||replace(gen_random_uuid()::text,'-','');
   insert into public.catalog_items(restaurant_id,code,category,label,detail,image_key,price_cents,available,position)
   select p_store,item_code,cat,title,p_data->>'detail',case when kind='layer' then image end,
    (p_data->>'price_cents')::int,(p_data->>'available')::boolean,coalesce(max(position),-1)+1
    from public.catalog_items where restaurant_id=p_store and category=cat;
  else
   update public.catalog_items set label=title,detail=p_data->>'detail',price_cents=(p_data->>'price_cents')::int,
    available=(p_data->>'available')::boolean where restaurant_id=p_store and code=item_code
    and price_cents=(p_data->>'old_price')::int and label=p_data->>'old_label'
    and available=(p_data->>'old_available')::boolean and detail is not distinct from (p_data->>'old_detail');
   if not found then raise exception 'Stale item'; end if;
  end if;
  return to_jsonb(item_code);
 end if;
 if staff<>'owner' then raise exception 'Forbidden'; end if;
 if p_action in ('create','store') then
  if title is null or length(title) not between 1 and 80 then raise exception 'Bad name';end if;
  if p_action='create' then
   if not platform then raise exception 'Forbidden';end if;
   insert into public.restaurants(slug,name,brand,accent)
    values(p_data->>'slug',title,title,p_data->>'accent') returning id into target;
   insert into public.categories select target,code,label,position,c.kind from public.categories c where restaurant_id=p_store;
   insert into public.catalog_items select target,code,category,label,detail,image_key,price_cents,available,position
     from public.catalog_items where restaurant_id=p_store;
   return to_jsonb(target);
  end if;
  update public.restaurants set name=title,brand=trim(p_data->>'brand'),accent=p_data->>'accent',
    menu_published=(p_data->>'published')::boolean where id=p_store and length(trim(p_data->>'brand')) between 1 and 80;
  if not found then raise exception 'Invalid store'; end if;
  return to_jsonb(p_store);
 end if;
 if p_action='team' then
  return (select coalesce(jsonb_agg(t order by t.email),'[]'::jsonb) from (
   select u.email,m.role,false as pending,(m.role='owner') as protected
   from public.memberships m join auth.users u on u.id=m.user_id where m.restaurant_id=p_store
   union all select p.email,p.role,true,false from montai_private.pending_staff p where p.restaurant_id=p_store
  ) t);
 end if;
 if p_action in ('grant','remove') and length(mail)<=254 and mail~'^[^ @]+@[^ @]+[.][^ @]+$' then
  if p_action='grant' and (assigned is null or assigned not in ('manager','cashier','kitchen')) then raise exception 'Invalid role';end if;
  select id into target from auth.users where lower(email)=mail and email_confirmed_at is not null and deleted_at is null;
  if exists(select from public.memberships where restaurant_id=p_store and user_id=target and role='owner')
   or exists(select from montai_private.platform_admins where user_id=target) then raise exception 'Protected'; end if;
  delete from montai_private.pending_staff where restaurant_id=p_store and email=mail;
  if p_action='remove' then
   delete from public.memberships where restaurant_id=p_store and user_id=target and role<>'owner';
  elsif target is null then
   insert into montai_private.pending_staff values(p_store,mail,assigned);
  else
   insert into public.memberships values(target,p_store,assigned)
    on conflict(user_id,restaurant_id) do update set role=excluded.role where memberships.role<>'owner';
  end if;
  return 'true'::jsonb;
 end if;
 raise exception 'Invalid operation';
end $$;
revoke all on function montai_private.manage_store(uuid,text,jsonb) from public,anon;
grant execute on function montai_private.manage_store(uuid,text,jsonb) to authenticated;
create function public.manage_montai_store(p_store uuid,p_action text,p_data jsonb)
returns jsonb language sql security invoker set search_path='' as $$
 select montai_private.manage_store(p_store,p_action,p_data);
$$;
revoke all on function public.manage_montai_store(uuid,text,jsonb) from public,anon;
grant execute on function public.manage_montai_store(uuid,text,jsonb) to authenticated;
notify pgrst,'reload schema';
