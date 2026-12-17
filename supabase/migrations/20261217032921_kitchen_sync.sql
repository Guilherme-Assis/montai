alter table public.orders
 add column stage_started_at timestamptz,
 add column kitchen_checks text[] not null default '{}';

create function montai_private.stage_clock() returns trigger
language plpgsql set search_path='' as $$
begin
 if old.status is distinct from new.status or old.demo_stage is distinct from new.demo_stage then
  new.stage_started_at:=clock_timestamp();
 end if;
 return new;
end $$;
revoke all on function montai_private.stage_clock() from public,anon,authenticated;
create trigger kitchen_stage before update of status,demo_stage on public.orders
 for each row execute function montai_private.stage_clock();

create function public.kitchen_queue(p_store uuid,p_demo boolean) returns jsonb
language plpgsql stable security invoker set search_path='' as $$
begin
 if not exists(select from public.memberships where user_id=auth.uid() and restaurant_id=p_store
   and role in ('owner','manager','kitchen')) then raise insufficient_privilege; end if;
 return (select coalesce(jsonb_agg(jsonb_build_object(
  'id',o.id,'ticket',o.ticket,'mode',o.mode,'stage',o.phase,'since',o.started,
  'checked',o.kitchen_checks,'lines',(
   select jsonb_agg(jsonb_build_object('n',l.line_no,'layers',l.layers) order by l.line_no)
   from public.order_lines l where l.restaurant_id=p_store and l.order_id=o.id
  )) order by o.started,o.ticket),'[]'::jsonb)
 from (select id,ticket,mode,kitchen_checks,coalesce(stage_started_at,created_at) started,
  case when is_demo then demo_stage else status end phase
  from public.orders where restaurant_id=p_store and is_demo=p_demo and status<>'cancelled'
   and (is_demo or payment_status='paid')) o
 where o.phase in ('queued','preparing','ready')
 or (o.phase='completed' and o.started>now()-interval '24 hours'));
end $$;
revoke all on function public.kitchen_queue(uuid,boolean) from public,anon;
grant execute on function public.kitchen_queue(uuid,boolean) to authenticated;

create function montai_private.check_layer(p_store uuid,p_order uuid,p_line int,p_index int,p_value boolean)
returns void language plpgsql security definer set search_path='' as $$
declare
 k text:=p_line::text||'.'||p_index::text;
begin
 perform 1 from public.memberships where user_id=auth.uid() and restaurant_id=p_store
  and role in ('owner','manager','kitchen') for share;
 if not found then raise insufficient_privilege; end if;
 update public.orders set kitchen_checks=case when p_value then array_append(array_remove(kitchen_checks,k),k)
  else array_remove(kitchen_checks,k) end
 where restaurant_id=p_store and id=p_order and p_value is not null and status<>'cancelled'
  and ((is_demo and demo_stage in ('queued','preparing','ready')) or
       (not is_demo and status in ('queued','preparing','ready') and payment_status='paid'))
  and exists(select from public.order_lines where restaurant_id=p_store and order_id=p_order
    and line_no=p_line and p_index between 0 and jsonb_array_length(layers)-1);
 if not found then raise exception 'Invalid order or layer';end if;
end $$;
revoke all on function montai_private.check_layer(uuid,uuid,int,int,boolean) from public,anon;
grant execute on function montai_private.check_layer(uuid,uuid,int,int,boolean) to authenticated;
create function public.kitchen_check(p_store uuid,p_order uuid,p_line int,p_index int,p_value boolean)
returns void language sql security invoker set search_path='' as $$
 select montai_private.check_layer(p_store,p_order,p_line,p_index,p_value);
$$;
revoke all on function public.kitchen_check(uuid,uuid,int,int,boolean) from public,anon;
grant execute on function public.kitchen_check(uuid,uuid,int,int,boolean) to authenticated;
alter publication supabase_realtime add table public.orders;
notify pgrst,'reload schema';
