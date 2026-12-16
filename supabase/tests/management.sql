begin;
do $$
declare
 a uuid:=gen_random_uuid(); u uuid:=gen_random_uuid(); w uuid:=gen_random_uuid();
 b uuid; code_new text; data jsonb;
begin
 insert into auth.users(id) values(u),(w);
 insert into montai_private.platform_admins values(u);
 select id into strict a from public.restaurants where slug='don-burgueria';
 perform set_config('request.jwt.claim.sub',u::text,true);
 set local role authenticated;
 if not public.manage_montai_store(null,'access','{}')::boolean then raise exception 'admin';end if;
 b:=(public.manage_montai_store(a,'create',jsonb_build_object('label','QA','slug',u,'accent','#123456'))#>>'{}')::uuid;
 perform public.manage_montai_store(b,'store','{"label":"Loja","brand":"QA","accent":"#654321","published":true}');
 perform public.manage_montai_store(b,'grant',jsonb_build_object('email',w||'@montai.invalid','role','manager'));
 if jsonb_array_length(public.manage_montai_store(b,'team','{}'))<2 then raise exception 'team';end if;
 reset role;
 update auth.users set email=w||'@montai.invalid',email_confirmed_at=now() where id=w;
 perform set_config('request.jwt.claim.sub',w::text,true);
 set local role authenticated;
 perform public.manage_montai_store(null,'access','{}');
 data:='{"category":"protein","label":"Nova carne","price_cents":1500,"available":true,"image_key":"beef"}';
 code_new:=public.manage_montai_store(b,'item',data)#>>'{}';
 perform public.manage_montai_store(b,'item',data||jsonb_build_object('code',code_new,'old_price',1500,'price_cents',1245,'old_label','Nova carne','old_available',true));
 if not exists(select from public.catalog_items where restaurant_id=b and code=code_new and price_cents=1245) then raise exception 'item';end if;
 if not public.get_montai_menu(u::text) @> jsonb_build_object('categories',jsonb_build_array(jsonb_build_object('items',jsonb_build_array(jsonb_build_object('code',code_new,'price',1245))))) then raise exception 'Menu mismatch';end if;
 begin
  perform public.manage_montai_store(a,'item',data);raise exception 'Cross store';
 exception when no_data_found then null;end;
 begin
  perform public.manage_montai_store(b,'team','{}');raise exception 'Role bypass';
 exception when raise_exception then if sqlerrm<>'Forbidden' then raise;end if;end;
 perform set_config('request.jwt.claim.sub',u::text,true);
 perform public.manage_montai_store(b,'remove',jsonb_build_object('email',w||'@montai.invalid'));
 perform set_config('request.jwt.claim.sub',w::text,true);
 if exists(select from public.restaurants where id=b) then raise exception 'Access not removed';end if;
 reset role;
end $$;
rollback;
