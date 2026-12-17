begin;
do $$
declare
 u uuid:=gen_random_uuid(); a uuid:=gen_random_uuid(); b uuid:=gen_random_uuid();
 device uuid:=gen_random_uuid(); o uuid:=gen_random_uuid(); q jsonb; stamp text;
begin
 insert into public.restaurants(id,slug,name,brand,accent) values(a,a::text,'QA','QA','#111111'),(b,b::text,'QA2','QA2','#222222');
 insert into public.kiosks(restaurant_id,id,name) values(a,device,'QA');
 insert into public.orders(restaurant_id,kiosk_id,id,request_id,ticket,mode,payment_method,total_cents,is_demo)
 values(a,device,o,gen_random_uuid(),1,'here','cashier',123,true);
 insert into public.order_lines values(a,o,1,'[{"label":"Pão"},{"label":"Carne"}]',123);
 insert into auth.users(id) values(u);
 insert into public.memberships values(u,a,'owner');
 perform set_config('request.jwt.claim.sub',u::text,true);
 set local role authenticated;
 if public.kitchen_queue(a,true)<>'[]' then raise exception 'Pending visible';end if;
 perform public.advance_montai_order(a,o,'awaiting_payment','queued');
 q:=public.kitchen_queue(a,true);
 if q#>>'{0,stage}' is distinct from 'queued' or public.kitchen_queue(a,false)<>'[]' then raise exception 'Wrong queue';end if;
 stamp:=q#>>'{0,since}';
 reset role;
 update public.memberships set role='kitchen' where user_id=u;
 set local role authenticated;
 perform public.kitchen_check(a,o,1,0,true);
 perform public.kitchen_check(a,o,1,1,true);
 perform public.kitchen_check(a,o,1,0,false);
 q:=public.kitchen_queue(a,true);
 if q#>'{0,checked}' is distinct from '["1.1"]'::jsonb or q#>>'{0,since}'<>stamp then raise exception 'Checklist';end if;
 begin
  perform public.kitchen_queue(b,true);raise exception 'Tenant leak';
 exception when insufficient_privilege then null;end;
 perform public.advance_montai_order(a,o,'queued','preparing');
 perform public.advance_montai_order(a,o,'preparing','ready');
 perform public.advance_montai_order(a,o,'ready','completed');
 if public.kitchen_queue(a,true)#>>'{0,stage}' is distinct from 'completed' then raise exception 'Delivery';end if;
 reset role;
end $$;
rollback;
