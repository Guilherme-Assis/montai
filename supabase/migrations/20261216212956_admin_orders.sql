alter table public.orders add column demo_stage text
 check (demo_stage is null or (is_demo and demo_stage in ('queued','preparing','ready','completed','cancelled')));
create index orders_admin_recent on public.orders(restaurant_id,created_at desc);
create function montai_private.advance_order(p_store uuid,p_order uuid,p_from text,p_to text)
returns void language plpgsql security definer set search_path='' as $$
declare
 o public.orders;
 staff text;
 stage text;
begin
 select role into strict staff from public.memberships
 where user_id=auth.uid() and restaurant_id=p_store for share;
 select * into strict o from public.orders where restaurant_id=p_store and id=p_order for update;
 stage:=coalesce(o.demo_stage,o.status);
 if stage is distinct from p_from or p_to is null then raise exception 'Stale order'; end if;
 if stage='awaiting_payment' and p_to in ('queued','cancelled') and o.payment_status='pending'
 and staff in ('owner','manager','cashier') and (o.is_demo or o.payment_method='cashier') then
  null;
 elsif ((stage='queued' and p_to='preparing') or (stage='preparing' and p_to='ready'))
 and staff in ('owner','manager','kitchen') then
  null;
 elsif stage='ready' and p_to='completed' and staff in ('owner','manager','cashier','kitchen') then
  null;
 else raise exception 'Invalid operation'; end if;
 if o.is_demo then
  update public.orders set demo_stage=p_to where restaurant_id=p_store and id=p_order;
 else
  update public.orders set status=p_to,payment_status=case when p_to='queued' then 'paid' else payment_status end
  where restaurant_id=p_store and id=p_order;
 end if;
end $$;
revoke all on function montai_private.advance_order(uuid,uuid,text,text) from public,anon;
grant execute on function montai_private.advance_order(uuid,uuid,text,text) to authenticated;
create function public.advance_montai_order(p_store uuid,p_order uuid,p_from text,p_to text)
returns void language sql security invoker set search_path='' as $$
 select montai_private.advance_order(p_store,p_order,p_from,p_to);
$$;
revoke all on function public.advance_montai_order(uuid,uuid,text,text) from public,anon;
grant execute on function public.advance_montai_order(uuid,uuid,text,text) to authenticated;
notify pgrst,'reload schema';
