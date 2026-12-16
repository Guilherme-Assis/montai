begin;
do $test$
declare
 a uuid:=gen_random_uuid(); b uuid:=gen_random_uuid(); device uuid:=gen_random_uuid();
 actor uuid:=gen_random_uuid(); req uuid:=gen_random_uuid();
 first_order public.orders; retry public.orders;
 basket jsonb:='[["bottom","beef","cheddar","top"],["sides_1"],["drinks_1"]]';
begin
 insert into public.restaurants(id,slug,name,brand,accent,enabled) values
 (a,a::text,'Test A','A','#112233',true),(b,b::text,'Test B','B','#112233',true);
 insert into public.kiosks(restaurant_id,id,name,enabled) values(a,device,'Test',true);
 insert into public.categories select a,code,label,position,kind from public.categories where restaurant_id=(select id from public.restaurants where slug='don-burgueria');
 insert into public.catalog_items select a,code,category,label,detail,image_key,price_cents,available,position from public.catalog_items where restaurant_id=(select id from public.restaurants where slug='don-burgueria');
 insert into auth.users(id) values(actor);
 insert into public.memberships values(actor,a,'cashier');
 set local role service_role;
 first_order:=public.submit_kiosk_order(a,device,req,'here','cashier',basket);
 retry:=public.submit_kiosk_order(a,device,req,'here','cashier',basket);
 if first_order.total_cents<>3547 or retry.id<>first_order.id or retry.ticket<>1 or retry.payment_status<>'pending' then raise exception 'Incorrect order'; end if;
 begin
  perform public.submit_kiosk_order(b,device,req,'here','cashier',basket);
  raise exception 'Cross-restaurant access';
 exception when raise_exception then if sqlerrm<>'Invalid kiosk' then raise; end if; end;
 begin
  perform public.submit_kiosk_order(a,device,gen_random_uuid(),'here','cashier','[["beef"],["missing"]]');
  raise exception 'Accepted invalid order';
 exception when raise_exception then if sqlerrm<>'Item unavailable' then raise; end if; end;
 begin
  update public.orders set status='queued' where restaurant_id=a;
  raise exception 'Pending order queued';
 exception when check_violation then null; end;
 reset role;
 perform set_config('request.jwt.claim.sub',actor::text,true);
 set local role authenticated;
 if (select count(*) from public.restaurants)<>1 or (select count(*) from public.orders)<>1 or (select count(*) from public.order_lines)<>3 then raise exception 'RLS or atomicity failed'; end if;
 update public.catalog_items set available=false where restaurant_id=a;
 if found then raise exception 'Cashier changed catalog'; end if;
 if has_function_privilege('authenticated','public.submit_kiosk_order(uuid,uuid,uuid,text,text,jsonb)','EXECUTE') or has_table_privilege('anon','public.orders','SELECT') then raise exception 'Excess access'; end if;
 reset role;
 update public.memberships set role='manager' where user_id=actor;
 set local role authenticated;
 update public.catalog_items set price_cents=1 where code='beef';
 if not found or (select count(*) from public.catalog_items where price_cents=1)<>1 then raise exception 'Manager update failed'; end if;
 reset role;
end $test$;
rollback;
