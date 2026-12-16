alter table public.orders add column is_demo boolean not null default false,
 add constraint demo_never_paid check(not is_demo or (payment_status='pending' and status in ('awaiting_payment','cancelled')));
insert into public.kiosks(restaurant_id,name)
 select id,'Montaí Demo' from public.restaurants where slug='don-burgueria';

create or replace function public.get_montai_menu(p_slug text) returns jsonb
language sql volatile security invoker set search_path='' as $$
 select montai_private.read_menu(p_slug) || jsonb_build_object('request_id',gen_random_uuid());
$$;

-- Public trial restricted to the disabled pilot and its dedicated demo device.
create function montai_private.demo_order(p_request uuid,p_mode text,p_method text,p_lines jsonb,p_total bigint)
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
 where r.slug='don-burgueria' and r.menu_published and not r.enabled and p_method=any(r.payment_methods)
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
revoke all on function montai_private.demo_order(uuid,text,text,jsonb,bigint) from public;
grant execute on function montai_private.demo_order(uuid,text,text,jsonb,bigint) to anon,authenticated;
create function public.submit_montai_demo(p_request uuid,p_mode text,p_method text,p_lines jsonb,p_total bigint)
returns jsonb language sql security invoker set search_path='' as $$
 select montai_private.demo_order(p_request,p_mode,p_method,p_lines,p_total);
$$;
revoke all on function public.submit_montai_demo(uuid,text,text,jsonb,bigint) from public;
grant execute on function public.submit_montai_demo(uuid,text,text,jsonb,bigint) to anon,authenticated;
notify pgrst,'reload schema';
