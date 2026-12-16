begin;
do $$
declare
 u uuid:=gen_random_uuid();
 a uuid:=gen_random_uuid(); b uuid:=gen_random_uuid(); cashier uuid:=gen_random_uuid();
 device uuid:=gen_random_uuid(); o uuid:=gen_random_uuid();
begin
 insert into auth.users(id) values(u);
 insert into montai_private.platform_admins values(u);
 insert into public.restaurants(id,slug,name,brand,accent) values (a,a::text,'QA','QA','#111111'),(b,b::text,'B','B','#111111');
 insert into public.kiosks(restaurant_id,id,name) values(a,device,'QA');
 insert into public.orders(restaurant_id,kiosk_id,id,request_id,ticket,mode,payment_method,total_cents,is_demo)
 values(a,device,o,gen_random_uuid(),1,'here','cashier',123,true);
 insert into auth.users(id) values(cashier);
 insert into public.memberships values(cashier,a,'cashier');
 perform set_config('request.jwt.claim.sub',cashier::text,true);
 set local role authenticated;
 if exists(select 1 from public.restaurants where id=b) then raise exception 'Cross tenant read';end if;
 perform public.advance_montai_order(a,o,'awaiting_payment','queued');
 begin
  perform public.advance_montai_order(a,o,'queued','preparing');
  raise exception 'Cashier cooked';
 exception when raise_exception then if sqlerrm<>'Invalid operation' then raise;end if;end;
 perform set_config('request.jwt.claim.sub',u::text,true);
 if (select count(*) from public.restaurants where id in(a,b))<>2 then raise exception 'Missing stores';end if;
 perform public.advance_montai_order(a,o,'queued','preparing');
 perform public.advance_montai_order(a,o,'preparing','ready');
 perform public.advance_montai_order(a,o,'ready','completed');
 if not exists(select 1 from public.orders where id=o and demo_stage='completed' and status='awaiting_payment' and payment_status='pending') then raise exception 'Demo leaked';end if;
 reset role;
end $$;
rollback;
