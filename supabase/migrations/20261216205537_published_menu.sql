create schema if not exists montai_private;
revoke all on schema montai_private from public, anon, authenticated;
grant usage on schema montai_private to anon, authenticated;
alter table public.restaurants add column menu_published boolean not null default false;
update public.restaurants set menu_published=true where slug='don-burgueria';

-- Catalog publication is independent of device activation and payment approval.
create function montai_private.read_menu(p_slug text) returns jsonb
language sql stable security definer set search_path='' as $$
 select jsonb_build_object(
  'brand',r.brand,'accent',r.accent,'methods',r.payment_methods,
  'categories',coalesce((
   select jsonb_agg(jsonb_build_object('code',c.code,'label',c.label,'kind',c.kind,
    'items',coalesce((
      select jsonb_agg(jsonb_build_object('code',i.code,'label',i.label,'detail',i.detail,
       'image',i.image_key,'price',i.price_cents) order by i.position)
      from public.catalog_items i where i.restaurant_id=c.restaurant_id
        and i.category=c.code and i.available
    ),'[]'::jsonb)
   ) order by c.position)
   from public.categories c where c.restaurant_id=r.id
  ),'[]'::jsonb)
 ) from public.restaurants r where r.slug=p_slug and r.menu_published;
$$;
revoke all on function montai_private.read_menu(text) from public;
grant execute on function montai_private.read_menu(text) to anon,authenticated;
create function public.get_montai_menu(p_slug text) returns jsonb
language sql stable security invoker set search_path='' as $$
 select montai_private.read_menu(p_slug);
$$;
revoke all on function public.get_montai_menu(text) from public;
grant execute on function public.get_montai_menu(text) to anon,authenticated;
notify pgrst, 'reload schema';

