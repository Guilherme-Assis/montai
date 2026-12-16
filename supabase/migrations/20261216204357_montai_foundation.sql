create table public.restaurants (
 id uuid primary key default gen_random_uuid(),
 slug text unique not null check(slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
 name text not null check(length(trim(name))>0),
 brand text not null, accent text not null check(accent ~ '^#[a-fA-F0-9]{6}$'),
 enabled boolean not null default false,
 payment_methods text[] not null default array['cashier'] check(payment_methods <@ array['cashier','pix','card']),
 created_at timestamptz not null default now()
);
create table public.memberships (
 user_id uuid references auth.users(id) on delete cascade,
 restaurant_id uuid references public.restaurants(id),
 role text not null check(role in ('owner','manager','cashier','kitchen')),
 primary key(user_id,restaurant_id)
);
create index memberships_restaurant on public.memberships(restaurant_id);
create table public.kiosks (
 restaurant_id uuid references public.restaurants(id),
 id uuid default gen_random_uuid(), name text not null,
 enabled boolean not null default false, last_seen_at timestamptz,
 primary key(restaurant_id,id), unique(restaurant_id,name)
);
create table public.categories (
 restaurant_id uuid references public.restaurants(id), code text,
 label text not null, position smallint not null,
 kind text not null check(kind in ('layer','side','drink')),
 primary key(restaurant_id,code), unique(restaurant_id,position)
);
create table public.catalog_items (
 restaurant_id uuid not null, code text, category text not null,
 label text not null, detail text, image_key text,
 price_cents integer not null check(price_cents between 0 and 10000000),
 available boolean not null default true, position smallint not null,
 primary key(restaurant_id,code),
 unique(restaurant_id,category,position),
 foreign key(restaurant_id,category) references public.categories(restaurant_id,code)
);
create table public.orders (
 restaurant_id uuid not null, id uuid default gen_random_uuid(),
 kiosk_id uuid not null, request_id uuid not null,
 ticket bigint not null check(ticket>0),
 mode text not null check(mode in ('here','takeaway')),
 payment_method text not null check(payment_method in ('cashier','pix','card')),
 payment_status text not null default 'pending' check(payment_status in ('pending','paid','failed','refunded')),
 status text not null default 'awaiting_payment' check(status in ('awaiting_payment','queued','preparing','ready','completed','cancelled')),
 total_cents bigint not null check(total_cents>=0),
 created_at timestamptz not null default now(),
 primary key(restaurant_id,id), unique(restaurant_id,ticket),
 unique(restaurant_id,kiosk_id,request_id),
 foreign key(restaurant_id,kiosk_id) references public.kiosks(restaurant_id,id),
 check(status in ('awaiting_payment','cancelled') or payment_status='paid')
);
create index orders_by_date on public.orders(restaurant_id,created_at desc);
create table public.order_lines (
 restaurant_id uuid not null, order_id uuid not null, line_no integer not null check(line_no>0),
 layers jsonb not null check(jsonb_typeof(layers)='array' and jsonb_array_length(layers)>0),
 subtotal_cents bigint not null check(subtotal_cents>=0),
 primary key(restaurant_id,order_id,line_no),
 foreign key(restaurant_id,order_id) references public.orders(restaurant_id,id)
);

do $roles$
declare t text;
begin
 foreach t in array array['restaurants','memberships','kiosks','categories','catalog_items','orders','order_lines'] loop
  execute format('alter table public.%I enable row level security',t);
  execute format('revoke all on public.%I from public, anon, authenticated',t);
  execute format('grant select on public.%I to authenticated',t);
  execute format('grant select,insert,update,delete on public.%I to service_role',t);
  if t <> 'memberships' then
   execute format('create policy member_read on public.%I for select to authenticated using (%I in (select restaurant_id from public.memberships where user_id=(select auth.uid())))',t,case when t='restaurants' then 'id' else 'restaurant_id' end);
  end if;
 end loop;
end $roles$;
create policy own_memberships on public.memberships for select to authenticated using(user_id=(select auth.uid()));
grant update(label,price_cents,available) on public.catalog_items to authenticated;
create policy manage_catalog on public.catalog_items for update to authenticated
 using(restaurant_id in (select restaurant_id from public.memberships where user_id=(select auth.uid()) and role in ('manager','owner')))
 with check(restaurant_id in (select restaurant_id from public.memberships where user_id=(select auth.uid()) and role in ('manager','owner')));

-- Demo fixtures, generated from the Sprint 4 catalog.
insert into public.restaurants(slug,name,brand,accent,payment_methods)
values ('don-burgueria','Don Burgueria','Montaí','#ff8844',array['pix','card','cashier']);
insert into public.kiosks(restaurant_id,name) select id,'Totem 01' from public.restaurants where slug='don-burgueria';
insert into public.categories(restaurant_id,code,label,position,kind) select r.id,v.* from public.restaurants r cross join (values
('base','Pão',0,'layer'),
('protein','Carnes',1,'layer'),
('cheese','Queijos',2,'layer'),
('extras','Adicionais',3,'layer'),
('sauce','Molhos',4,'layer'),
('top','Pão de cima',5,'layer'),
('sides','Acompanhamentos',6,'side'),
('drinks','Bebidas',7,'drink')
) as v where r.slug='don-burgueria';
insert into public.catalog_items(restaurant_id,code,category,label,detail,image_key,price_cents,position) select r.id,v.* from public.restaurants r cross join (values
('bottom','base','Base brioche',null,'bottom',300,0),
('aus','base','Australiano',null,'aus',350,1),
('parm','base','Manteiga com parmesão',null,'parm',350,2),
('butter','base','Manteiga',null,'butter',250,3),
('beef','protein','Carne 130 g',null,'beef',900,0),
('sausage','protein','Linguiça artesanal 130 g',null,'sausage',1000,1),
('chicken','protein','Frango empanado',null,'chicken',1050,2),
('veggie','protein','Vegetariano',null,'veggie',1200,3),
('cheddar','cheese','Cheddar',null,'cheddar',350,0),
('prato','cheese','Queijo prato',null,'prato',300,1),
('mozzarella','cheese','Muçarela empanada 130 g',null,'mozzarella',950,2),
('bacon','extras','Bacon',null,'bacon',500,0),
('lettuce','extras','Alface',null,'lettuce',100,1),
('tomato','extras','Tomate',null,'tomato',100,2),
('onion','extras','Cebola roxa',null,'onion',150,3),
('arugula','extras','Rúcula',null,'arugula',150,4),
('farofa','extras','Farofa de bacon',null,'farofa',300,5),
('crispy','extras','Cebola crispy',null,'crispy',300,6),
('caramel','extras','Cebola caramelizada',null,'caramel',300,7),
('rings','extras','Onion rings',null,'rings',450,8),
('sauce','sauce','Molho da casa',null,'sauce',200,0),
('bbq','sauce','Barbecue',null,'bbq',300,1),
('ranch','sauce','Ranch',null,'ranch',350,2),
('sour','sauce','Sour cream',null,'sour',400,3),
('chimichurri','sauce','Chimichurri',null,'chimichurri',250,4),
('green','sauce','Maionese verde',null,'green',200,5),
('baconese','sauce','Baconese',null,'baconese',400,6),
('pesto','sauce','Pesto',null,'pesto',500,7),
('top','top','Topo brioche',null,'top',299,0),
('ausTop','top','Topo australiano',null,'ausTop',349,1),
('parmTop','top','Topo com parmesão',null,'parmTop',349,2),
('butterTop','top','Topo manteiga',null,'butterTop',249,3),
('sides_1','sides','Batata palito','150 g',null,999,0),
('sides_2','sides','Batata rústica','Porção média',null,1099,1),
('sides_3','sides','Onion rings','Porção média','rings',1299,2),
('sides_4','sides','Nuggets','8 unidades',null,1599,3),
('drinks_1','drinks','Coca-Cola','310 ml',null,699,0),
('drinks_2','drinks','Coca-Cola Zero','310 ml',null,699,1),
('drinks_3','drinks','Guaraná Kuat','310 ml',null,599,2),
('drinks_4','drinks','Água mineral','500 ml',null,450,3)
) as v where r.slug='don-burgueria';
