begin;
do $$
declare
 u uuid:=gen_random_uuid(); b uuid; pilot uuid; data jsonb; slug_in text:=u::text;
begin
 insert into auth.users(id) values(u);
 insert into montai_private.platform_admins values(u);
 select id into strict pilot from public.restaurants where slug='don-burgueria';
 perform set_config('request.jwt.claim.sub',u::text,true);
 set local role authenticated;
 b:=(public.manage_montai_store(pilot,'create',jsonb_build_object('label','QA','slug',slug_in,'accent','#aabbcc'))#>>'{}')::uuid;
 if public.get_montai_menu(slug_in) is not null or public.preview_montai_menu(slug_in) is null then raise exception 'Preview'; end if;
 data:='{"label":"QA","brand":"Teste","accent":"#cc3344","background_color":"#112233","published":true}';
 begin
  perform public.manage_montai_store(b,'store',data||jsonb_build_object('logo_path',pilot||'/logo/test.png'));
  raise exception 'Foreign media';
 exception when raise_exception then if sqlerrm<>'Invalid media' then raise; end if; end;
 perform public.manage_montai_store(b,'store',data);
 perform public.manage_montai_store(b,'item','{"label":"Novo","category":"protein","image_key":"beef","available":true,"price_cents":1075,"scale_pct":80,"shift_x":5,"shift_y":-3}');
 set local role anon;
 if not public.get_montai_menu(slug_in) @> '{"brand":"Teste","backgroundColor":"#112233","categories":[{"items":[{"scale":80,"x":5,"y":-3}]}]}' then raise exception 'Brand';end if;
 perform public.submit_shop_demo(slug_in,u,'here','cashier','[["beef"]]',900);
 reset role;
 if not exists(select from public.orders where request_id=u and restaurant_id=b and is_demo) then raise exception 'Wrong store';end if;
end $$;
rollback;
