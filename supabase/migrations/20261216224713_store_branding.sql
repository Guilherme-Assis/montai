insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
 values('montai-media','montai-media',true,3145728,array['image/png','image/jpeg','image/webp']);
create policy montai_upload on storage.objects for insert to authenticated with check (
 bucket_id='montai-media' and name ~ '^[a-f0-9-]{36}/(item|logo|background)/[a-f0-9-]{36}[.](png|jpg|webp)$'
 and exists(select from public.memberships m where m.user_id=(select auth.uid())
 and m.restaurant_id::text=split_part(name,'/',1)
 and (m.role='owner' or (m.role='manager' and split_part(name,'/',2)='item')))
);
alter table public.restaurants add column logo_path text,add column background_path text,
 add column background_color text not null default '#101012' check(background_color ~ '^#[a-fA-F0-9]{6}$');
alter table public.catalog_items add column photo_path text,
 add column scale_pct smallint not null default 100 check(scale_pct between 50 and 140),
 add column shift_x smallint not null default 0 check(shift_x between -15 and 15),
 add column shift_y smallint not null default 0 check(shift_y between -15 and 15);

create function montai_private.media_path(shop uuid,kind text,path text)
returns text language plpgsql set search_path='' as $$
begin
 if path is null then return null; end if;
 if path not like shop::text||'/'||kind||'/%' or not exists(
  select from storage.objects where bucket_id='montai-media' and name=path)
 then raise exception 'Invalid media';end if;
 return path;
end $$;
revoke all on function montai_private.media_path(uuid,text,text) from public,anon,authenticated;

alter function montai_private.manage_store(uuid,text,jsonb) rename to manage_store_v1;
revoke all on function montai_private.manage_store_v1(uuid,text,jsonb) from public,anon,authenticated;
create function montai_private.manage_store(p_store uuid,p_action text,p_data jsonb)
returns jsonb language plpgsql security definer set search_path='' as $$
declare result jsonb; shop uuid;
begin
 result:=montai_private.manage_store_v1(p_store,p_action,p_data);
 if p_action='item' and p_data?'scale_pct' then
  update public.catalog_items set photo_path=montai_private.media_path(p_store,'item',p_data->>'photo_path'),
   scale_pct=(p_data->>'scale_pct')::int,shift_x=(p_data->>'shift_x')::int,shift_y=(p_data->>'shift_y')::int
   where restaurant_id=p_store and code=result#>>'{}';
 elsif p_action in ('store','create') then
  shop:=(result#>>'{}')::uuid;
  if p_action='create' then
   insert into public.kiosks(restaurant_id,name) values(shop,'Montaí Demo');
  elsif p_data?'background_color' then
   update public.restaurants set background_color=p_data->>'background_color',
    logo_path=montai_private.media_path(shop,'logo',p_data->>'logo_path'),
    background_path=montai_private.media_path(shop,'background',p_data->>'background_path') where id=shop;
  end if;
 end if;
 return result;
end $$;
revoke all on function montai_private.manage_store(uuid,text,jsonb) from public,anon;
grant execute on function montai_private.manage_store(uuid,text,jsonb) to authenticated;
create or replace function public.manage_montai_store(p_store uuid,p_action text,p_data jsonb)
returns jsonb language sql security invoker set search_path='' as $$
 select montai_private.manage_store(p_store,p_action,p_data);
$$;
create function montai_private.menu_data(p_slug text,preview boolean) returns jsonb
language sql stable security definer set search_path='' as $$
 select jsonb_build_object(
  'slug',r.slug,'logo',r.logo_path,'background',r.background_path,'backgroundColor',r.background_color,
  'brand',r.brand,'accent',r.accent,'methods',r.payment_methods,
  'categories',coalesce((
   select jsonb_agg(jsonb_build_object('code',c.code,'label',c.label,'kind',c.kind,
    'items',coalesce((
      select jsonb_agg(jsonb_build_object('code',i.code,'label',i.label,'detail',i.detail,
       'photo',i.photo_path,'scale',i.scale_pct,'x',i.shift_x,'y',i.shift_y,
       'image',i.image_key,'price',i.price_cents) order by i.position)
      from public.catalog_items i where i.restaurant_id=c.restaurant_id
        and i.category=c.code and i.available
    ),'[]'::jsonb)
   ) order by c.position)
   from public.categories c where c.restaurant_id=r.id
  ),'[]'::jsonb)
 ) from public.restaurants r where r.slug=p_slug and ((not preview and r.menu_published) or (preview and exists(
  select from public.memberships m where m.restaurant_id=r.id and m.user_id=auth.uid() and m.role in ('owner','manager'))));
$$;

revoke all on function montai_private.menu_data(text,boolean) from public,anon;
grant execute on function montai_private.menu_data(text,boolean) to authenticated;
create or replace function montai_private.read_menu(p_slug text) returns jsonb
 language sql stable security definer set search_path='' as $$ select montai_private.menu_data(p_slug,false); $$;
create function public.preview_montai_menu(p_slug text) returns jsonb
 language sql stable security invoker set search_path='' as $$ select montai_private.menu_data(p_slug,true); $$;
revoke all on function public.preview_montai_menu(text) from public,anon;
grant execute on function public.preview_montai_menu(text) to authenticated;
create function montai_private.shop_demo_order(p_slug text,p_request uuid,p_mode text,p_method text,p_lines jsonb,p_total bigint)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
 p_restaurant uuid;
 p_kiosk uuid;
 result public.orders;
 item record;
 line jsonb;
 code_in text;
 snapshot jsonb;
 line_total bigint;
 n integer:=0;
 base integer;
 lid integer;
begin
 if p_request is null or p_total is null or p_lines is null or pg_column_size(p_lines)>65536
 or jsonb_typeof(p_lines)<>'array' or jsonb_array_length(p_lines) not between 1 and 40 then
  raise exception 'Invalid order';
 end if;
 select r.id,k.id into strict p_restaurant,p_kiosk from public.restaurants r
 join public.kiosks k on k.restaurant_id=r.id and k.name='Montaí Demo' and not k.enabled
 where r.slug=p_slug and r.menu_published and not r.enabled and p_method=any(r.payment_methods)
 for update of r,k;
 select * into result from public.orders where restaurant_id=p_restaurant and kiosk_id=p_kiosk and request_id=p_request;
 if found then
  if result.mode is distinct from p_mode or result.payment_method is distinct from p_method or
    p_lines is distinct from (select jsonb_agg((select jsonb_agg(e.value->'code' order by e.ordinality)
     from jsonb_array_elements(l.layers) with ordinality e) order by l.line_no)
     from public.order_lines l where l.restaurant_id=p_restaurant and l.order_id=result.id)
  then raise exception 'Request ID reused with different content'; end if;
 else
  if (select count(*) from public.orders where restaurant_id=p_restaurant and is_demo
    and created_at>now()-interval '1 minute')>=20 then raise exception 'Demo limit'; end if;
 insert into public.orders(restaurant_id,kiosk_id,request_id,mode,payment_method,total_cents,ticket,is_demo)
 select p_restaurant,p_kiosk,p_request,p_mode,p_method,0,coalesce(max(ticket),0)+1,true from public.orders where restaurant_id=p_restaurant
 returning * into result;
 for line in select value from jsonb_array_elements(p_lines) loop
  if jsonb_typeof(line)<>'array' or jsonb_array_length(line) not between 1 and 64 then raise exception 'Empty line'; end if;
  n:=n+1; line_total:=0; snapshot:='[]'; base:=null; lid:=null;
  for code_in in select value from jsonb_array_elements_text(line) loop
   select i.*,c.kind into item from public.catalog_items i join public.categories c
    on c.restaurant_id=i.restaurant_id and c.code=i.category
    where i.restaurant_id=p_restaurant and i.code=code_in and i.available for share of i;
   if not found then raise exception 'Item unavailable'; end if;
   if item.kind<>'layer' and jsonb_array_length(line)<>1 then raise exception 'Separate extras from layers'; end if;
   if item.category='base' then
    if base is not null then raise exception 'Duplicate base'; end if;
    base:=item.position;
   elsif item.category='top' then
    if lid is not null then raise exception 'Duplicate top'; end if;
    lid:=item.position;
   end if;
   line_total:=line_total+item.price_cents;
   snapshot:=snapshot||jsonb_build_array(jsonb_build_object('code',code_in,'label',item.label,'price_cents',item.price_cents,'category',item.category));
  end loop;
  if base<>lid then raise exception 'Bread mismatch'; end if;
  insert into public.order_lines(restaurant_id,order_id,line_no,layers,subtotal_cents)
   values(p_restaurant,result.id,n,snapshot,line_total);
 end loop;
 update public.orders set total_cents=(select sum(subtotal_cents) from public.order_lines where restaurant_id=p_restaurant and order_id=result.id)
 where restaurant_id=p_restaurant and id=result.id returning * into result;
 end if;
 if not result.is_demo or result.total_cents<>p_total then raise exception 'Menu changed'; end if;
 return jsonb_build_object('ticket',result.ticket,'total',result.total_cents);
end $$;
revoke all on function montai_private.shop_demo_order(text,uuid,text,text,jsonb,bigint) from public;
grant execute on function montai_private.shop_demo_order(text,uuid,text,text,jsonb,bigint) to anon,authenticated;
create function public.submit_shop_demo(p_slug text,p_request uuid,p_mode text,p_method text,p_lines jsonb,p_total bigint)
returns jsonb language sql security invoker set search_path='' as $$
 select montai_private.shop_demo_order(p_slug,p_request,p_mode,p_method,p_lines,p_total);
$$;
revoke all on function public.submit_shop_demo(text,uuid,text,text,jsonb,bigint) from public;
grant execute on function public.submit_shop_demo(text,uuid,text,text,jsonb,bigint) to anon,authenticated;
notify pgrst,'reload schema';
