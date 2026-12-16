-- Only a trusted backend may submit an order after authenticating the device.
create function public.submit_kiosk_order(
 p_restaurant uuid,p_kiosk uuid,p_request uuid,p_mode text,p_method text,p_lines jsonb
) returns public.orders language plpgsql security invoker set search_path='' as $$
declare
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
 -- Serialize issuance by restaurant, including retries.
 perform 1 from public.restaurants where id=p_restaurant and enabled and p_method=any(payment_methods) for update;
 if not found then raise exception 'Restaurant or payment method disabled'; end if;
 perform 1 from public.kiosks where restaurant_id=p_restaurant and id=p_kiosk and enabled for share;
 if not found then raise exception 'Invalid kiosk'; end if;
 select * into result from public.orders where restaurant_id=p_restaurant and kiosk_id=p_kiosk and request_id=p_request;
 if found then
  if result.mode is distinct from p_mode or result.payment_method is distinct from p_method or
    p_lines is distinct from (select jsonb_agg((select jsonb_agg(e.value->'code' order by e.ordinality)
     from jsonb_array_elements(l.layers) with ordinality e) order by l.line_no)
     from public.order_lines l where l.restaurant_id=p_restaurant and l.order_id=result.id)
  then raise exception 'Request ID reused with different content'; end if;
  return result;
 end if;
 if p_lines is null or jsonb_typeof(p_lines)<>'array' or jsonb_array_length(p_lines)=0 then raise exception 'Empty order'; end if;
 insert into public.orders(restaurant_id,kiosk_id,request_id,mode,payment_method,total_cents,ticket)
 select p_restaurant,p_kiosk,p_request,p_mode,p_method,0,coalesce(max(ticket),0)+1 from public.orders where restaurant_id=p_restaurant
 returning * into result;
 for line in select value from jsonb_array_elements(p_lines) loop
  if jsonb_typeof(line)<>'array' or jsonb_array_length(line)=0 then raise exception 'Empty line'; end if;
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
 return result;
end $$;
revoke all on function public.submit_kiosk_order(uuid,uuid,uuid,text,text,jsonb) from public,anon,authenticated;
grant execute on function public.submit_kiosk_order(uuid,uuid,uuid,text,text,jsonb) to service_role;
