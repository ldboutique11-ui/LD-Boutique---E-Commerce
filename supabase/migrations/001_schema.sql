-- LD Boutique e-commerce schema
-- All writes go through SECURITY DEFINER functions that check an admin/customer session token.

create schema if not exists private;

create table if not exists public.categories (
  id serial primary key,
  name text not null,
  slug text not null unique,
  description text,
  image text,
  sort int not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  sku text,
  category_id int references public.categories(id) on delete set null,
  description text,
  price numeric(10,2) not null,
  mrp numeric(10,2),
  color text,
  fabric text,
  images text[] not null default '{}',
  video_url text,
  sizes jsonb not null default '{}'::jsonb,          -- {"S": 3, "M": 0, ...}
  extra_details jsonb not null default '[]'::jsonb,  -- [{"label": "...", "value": "..."}]
  tags text[] not null default '{}',                 -- new | trending | bestseller
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  customer_name text not null,
  rating int not null check (rating between 1 and 5),
  comment text,
  is_visible boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.customers (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  phone text not null unique,
  email text,
  address text,
  username text not null unique,
  password_hash text not null,
  created_at timestamptz not null default now()
);

create sequence if not exists public.order_no_seq start 1001;
create sequence if not exists public.invoice_no_seq start 1;

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  order_no text not null unique default ('LD' || nextval('public.order_no_seq')),
  customer_id uuid references public.customers(id) on delete set null,
  customer_name text not null,
  phone text not null,
  email text,
  address text,
  items jsonb not null default '[]'::jsonb, -- [{product_id,name,size,qty,price,image}]
  subtotal numeric(10,2) not null default 0,
  discount numeric(10,2) not null default 0,
  shipping numeric(10,2) not null default 0,
  total numeric(10,2) not null default 0,
  status text not null default 'pending' check (status in ('pending','confirmed','shipped','out_for_delivery','delivered','cancelled')),
  source text not null default 'online' check (source in ('online','offline','whatsapp')),
  stock_deducted boolean not null default false,
  payment_status text not null default 'unpaid' check (payment_status in ('unpaid','paid')),
  payment_mode text,
  courier_name text,
  tracking_no text,
  notes text,
  invoice_no text unique,
  status_history jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  confirmed_at timestamptz
);
create index if not exists orders_created_idx on public.orders(created_at desc);

create table if not exists public.settings (
  key text primary key,
  value jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

create table if not exists private.admin_users (
  username text primary key,
  password_hash text not null
);
create table if not exists private.admin_sessions (
  token text primary key,
  username text not null,
  expires_at timestamptz not null
);
create table if not exists private.customer_sessions (
  token text primary key,
  customer_id uuid not null references public.customers(id) on delete cascade,
  expires_at timestamptz not null
);
create table if not exists private.app_secret (
  id int primary key default 1,
  secret text not null
);

-- RLS: public can only read active catalogue + visible reviews
alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.reviews enable row level security;
alter table public.customers enable row level security;
alter table public.orders enable row level security;
alter table public.settings enable row level security;

drop policy if exists "public read categories" on public.categories;
create policy "public read categories" on public.categories for select using (true);
drop policy if exists "public read products" on public.products;
create policy "public read products" on public.products for select using (is_active);
drop policy if exists "public read reviews" on public.reviews;
create policy "public read reviews" on public.reviews for select using (is_visible);

revoke all on schema private from anon, authenticated;

-- ---------- helpers ----------
create or replace function private.is_admin(p_token text) returns boolean
language sql security definer set search_path = '' as $$
  select exists(select 1 from private.admin_sessions where token = p_token and expires_at > now());
$$;

create or replace function private.require_admin(p_token text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if p_token is null or not private.is_admin(p_token) then
    raise exception 'Unauthorized' using errcode = '28000';
  end if;
end $$;

create or replace function private.gen_password(p_name text) returns text
language sql volatile set search_path = '' as $$
  select lower(coalesce(nullif(regexp_replace(split_part(trim(p_name),' ',1),'[^A-Za-z]','','g'),''),'ld'))
         || lpad((floor(random()*10000))::int::text, 4, '0');
$$;

create or replace function private.norm_phone(p text) returns text
language sql immutable set search_path = '' as $$
  select right(regexp_replace(coalesce(p,''),'\D','','g'), 10);
$$;

-- deduct (sign = -1) or restore (sign = 1) stock for an order's items
create or replace function private.apply_stock(p_items jsonb, p_sign int) returns void
language plpgsql security definer set search_path = '' as $$
declare it jsonb; cur int;
begin
  for it in select * from jsonb_array_elements(p_items) loop
    if (it->>'product_id') is null then continue; end if;
    select coalesce((sizes->>(it->>'size'))::int, 0) into cur
      from public.products where id = (it->>'product_id')::uuid for update;
    if not found then continue; end if;
    if p_sign < 0 and cur < (it->>'qty')::int then
      raise exception 'Not enough stock for % (size %). Available: %', it->>'name', it->>'size', cur;
    end if;
    update public.products
      set sizes = jsonb_set(sizes, array[it->>'size'], to_jsonb(cur + p_sign * (it->>'qty')::int), true),
          updated_at = now()
      where id = (it->>'product_id')::uuid;
  end loop;
end $$;

-- build items with real prices from the DB
create or replace function private.price_items(p_items jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare it jsonb; pr record; out jsonb := '[]'::jsonb; q int;
begin
  for it in select * from jsonb_array_elements(p_items) loop
    q := greatest(coalesce((it->>'qty')::int, 1), 1);
    if (it->>'product_id') is not null then
      select id, name, price, images, sizes, is_active into pr from public.products where id = (it->>'product_id')::uuid;
      if not found then raise exception 'Product not found'; end if;
      out := out || jsonb_build_object(
        'product_id', pr.id, 'name', pr.name, 'size', it->>'size', 'qty', q,
        'price', coalesce((it->>'price')::numeric, pr.price),
        'image', coalesce(pr.images[1], ''));
    else
      -- free-text item (offline orders for items not in the catalogue)
      out := out || jsonb_build_object('product_id', null, 'name', coalesce(it->>'name','Item'),
        'size', it->>'size', 'qty', q, 'price', coalesce((it->>'price')::numeric, 0), 'image', '');
    end if;
  end loop;
  return out;
end $$;

create or replace function private.upsert_customer(p_name text, p_phone text, p_email text, p_address text,
  out customer_id uuid, out username text, out password text, out is_new boolean)
language plpgsql security definer set search_path = '' as $$
declare ph text := private.norm_phone(p_phone);
begin
  if length(ph) < 10 then raise exception 'Please enter a valid 10-digit mobile number'; end if;
  select c.id, c.username into customer_id, username from public.customers c where c.phone = ph;
  if found then
    is_new := false; password := null;
    update public.customers set email = coalesce(nullif(p_email,''), email),
      address = coalesce(nullif(p_address,''), address), name = coalesce(nullif(p_name,''), name)
      where id = customer_id;
  else
    is_new := true; username := ph; password := private.gen_password(p_name);
    insert into public.customers(name, phone, email, address, username, password_hash)
      values (p_name, ph, nullif(p_email,''), p_address, ph, extensions.crypt(password, extensions.gen_salt('bf')))
      returning id into customer_id;
  end if;
end $$;

-- ---------- PUBLIC API ----------
create or replace function public.place_order(p jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare items jsonb; it jsonb; cust record; sub numeric := 0; o record; avail int;
begin
  if jsonb_array_length(coalesce(p->'items','[]'::jsonb)) = 0 then raise exception 'Cart is empty'; end if;
  if coalesce(trim(p->>'name'),'') = '' or coalesce(trim(p->>'address'),'') = '' then
    raise exception 'Name and address are required';
  end if;
  -- online orders: always use catalogue prices
  items := private.price_items((select jsonb_agg(e - 'price') from jsonb_array_elements(p->'items') e));
  for it in select * from jsonb_array_elements(items) loop
    avail := null;
    select coalesce((sizes->>(it->>'size'))::int,0) into avail from public.products where id = (it->>'product_id')::uuid and is_active;
    if coalesce(avail,0) < (it->>'qty')::int then
      raise exception '% (size %) is out of stock', it->>'name', it->>'size';
    end if;
    sub := sub + (it->>'price')::numeric * (it->>'qty')::int;
  end loop;
  select * into cust from private.upsert_customer(p->>'name', p->>'phone', p->>'email', p->>'address');
  insert into public.orders(customer_id, customer_name, phone, email, address, items, subtotal, total, source, status_history)
  values (cust.customer_id, p->>'name', private.norm_phone(p->>'phone'), nullif(p->>'email',''), p->>'address', items, sub, sub, 'online',
          jsonb_build_array(jsonb_build_object('status','pending','at',now())))
  returning * into o;
  return jsonb_build_object('order_no', o.order_no, 'id', o.id, 'total', o.total, 'items', o.items,
    'username', cust.username, 'password', cust.password, 'is_new_customer', cust.is_new, 'created_at', o.created_at);
end $$;

create or replace function public.add_review(p_product_id uuid, p_name text, p_rating int, p_comment text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if coalesce(trim(p_name),'') = '' then raise exception 'Name is required'; end if;
  insert into public.reviews(product_id, customer_name, rating, comment) values (p_product_id, left(p_name,80), p_rating, left(p_comment,2000));
end $$;

create or replace function public.customer_login(p_username text, p_password text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare c record; t text;
begin
  select * into c from public.customers where username = trim(p_username) or phone = private.norm_phone(p_username) limit 1;
  if not found or c.password_hash <> extensions.crypt(p_password, c.password_hash) then
    raise exception 'Invalid user ID or password';
  end if;
  t := encode(extensions.gen_random_bytes(24), 'hex');
  insert into private.customer_sessions values (t, c.id, now() + interval '30 days');
  return jsonb_build_object('token', t, 'name', c.name, 'username', c.username);
end $$;

create or replace function public.customer_orders(p_token text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare cid uuid;
begin
  select customer_id into cid from private.customer_sessions where token = p_token and expires_at > now();
  if cid is null then raise exception 'Session expired. Please login again.' using errcode = '28000'; end if;
  return jsonb_build_object(
    'customer', (select jsonb_build_object('name', name, 'phone', phone, 'email', email, 'address', address) from public.customers where id = cid),
    'orders', coalesce((select jsonb_agg(jsonb_build_object('order_no', order_no, 'items', items, 'total', total, 'status', status,
      'status_history', status_history, 'courier_name', courier_name, 'tracking_no', tracking_no, 'created_at', created_at) order by created_at desc)
      from public.orders where customer_id = cid), '[]'::jsonb));
end $$;

create or replace function public.public_store_info() returns jsonb
language sql security definer set search_path = '' as $$
  select coalesce((select value from public.settings where key = 'store_info'), '{}'::jsonb);
$$;

-- server-only: read integration settings with the app secret (used by Next.js API routes)
create or replace function public.internal_get_settings(p_secret text) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  if not exists(select 1 from private.app_secret where secret = p_secret) then raise exception 'Unauthorized'; end if;
  return coalesce((select jsonb_object_agg(key, value) from public.settings), '{}'::jsonb);
end $$;

-- ---------- ADMIN API ----------
create or replace function public.admin_login(p_username text, p_password text) returns text
language plpgsql security definer set search_path = '' as $$
declare a record; t text;
begin
  select * into a from private.admin_users where username = p_username;
  if not found or a.password_hash <> extensions.crypt(p_password, a.password_hash) then
    raise exception 'Invalid admin ID or password';
  end if;
  delete from private.admin_sessions where expires_at < now();
  t := encode(extensions.gen_random_bytes(24), 'hex');
  insert into private.admin_sessions values (t, a.username, now() + interval '7 days');
  return t;
end $$;

create or replace function public.admin_check(p_token text) returns boolean
language sql security definer set search_path = '' as $$ select private.is_admin(p_token); $$;

create or replace function public.admin_logout(p_token text) returns void
language sql security definer set search_path = '' as $$ delete from private.admin_sessions where token = p_token; $$;

create or replace function public.admin_change_password(p_token text, p_old text, p_new text) returns void
language plpgsql security definer set search_path = '' as $$
declare u text;
begin
  perform private.require_admin(p_token);
  select username into u from private.admin_sessions where token = p_token;
  if not exists(select 1 from private.admin_users where username = u and password_hash = extensions.crypt(p_old, password_hash)) then
    raise exception 'Current password is wrong';
  end if;
  if length(p_new) < 6 then raise exception 'New password must be at least 6 characters'; end if;
  update private.admin_users set password_hash = extensions.crypt(p_new, extensions.gen_salt('bf')) where username = u;
end $$;

create or replace function public.admin_list_products(p_token text) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  perform private.require_admin(p_token);
  return coalesce((select jsonb_agg(to_jsonb(p) order by p.created_at desc) from public.products p), '[]'::jsonb);
end $$;

create or replace function public.admin_upsert_product(p_token text, p jsonb) returns uuid
language plpgsql security definer set search_path = '' as $$
declare pid uuid; s text;
begin
  perform private.require_admin(p_token);
  s := coalesce(nullif(p->>'slug',''), trim(both '-' from regexp_replace(lower(p->>'name'), '[^a-z0-9]+', '-', 'g')));
  if (p->>'id') is null then
    if exists(select 1 from public.products where slug = s) then s := s || '-' || substr(md5(random()::text),1,4); end if;
    insert into public.products(name, slug, sku, category_id, description, price, mrp, color, fabric, images, video_url, sizes, extra_details, tags, is_active)
    values (p->>'name', s, p->>'sku', nullif(p->>'category_id','')::int, p->>'description', (p->>'price')::numeric, nullif(p->>'mrp','')::numeric,
      p->>'color', p->>'fabric', coalesce(array(select jsonb_array_elements_text(p->'images')), '{}'), nullif(p->>'video_url',''),
      coalesce(p->'sizes','{}'::jsonb), coalesce(p->'extra_details','[]'::jsonb), coalesce(array(select jsonb_array_elements_text(p->'tags')), '{}'),
      coalesce((p->>'is_active')::boolean, true))
    returning id into pid;
  else
    pid := (p->>'id')::uuid;
    update public.products set name = p->>'name', sku = p->>'sku', category_id = nullif(p->>'category_id','')::int, description = p->>'description',
      price = (p->>'price')::numeric, mrp = nullif(p->>'mrp','')::numeric, color = p->>'color', fabric = p->>'fabric',
      images = coalesce(array(select jsonb_array_elements_text(p->'images')), '{}'), video_url = nullif(p->>'video_url',''),
      sizes = coalesce(p->'sizes','{}'::jsonb), extra_details = coalesce(p->'extra_details','[]'::jsonb),
      tags = coalesce(array(select jsonb_array_elements_text(p->'tags')), '{}'), is_active = coalesce((p->>'is_active')::boolean, true),
      updated_at = now()
    where id = pid;
  end if;
  return pid;
end $$;

create or replace function public.admin_delete_product(p_token text, p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin perform private.require_admin(p_token); delete from public.products where id = p_id; end $$;

create or replace function public.admin_update_stock(p_token text, p_id uuid, p_sizes jsonb) returns void
language plpgsql security definer set search_path = '' as $$
begin perform private.require_admin(p_token); update public.products set sizes = p_sizes, updated_at = now() where id = p_id; end $$;

create or replace function public.admin_upsert_category(p_token text, p jsonb) returns int
language plpgsql security definer set search_path = '' as $$
declare cid int; s text;
begin
  perform private.require_admin(p_token);
  s := coalesce(nullif(p->>'slug',''), trim(both '-' from regexp_replace(lower(p->>'name'), '[^a-z0-9]+', '-', 'g')));
  if (p->>'id') is null then
    insert into public.categories(name, slug, description, image, sort) values (p->>'name', s, p->>'description', p->>'image', coalesce((p->>'sort')::int,0)) returning id into cid;
  else
    cid := (p->>'id')::int;
    update public.categories set name = p->>'name', slug = s, description = p->>'description', image = p->>'image', sort = coalesce((p->>'sort')::int,0) where id = cid;
  end if;
  return cid;
end $$;

create or replace function public.admin_delete_category(p_token text, p_id int) returns void
language plpgsql security definer set search_path = '' as $$
begin perform private.require_admin(p_token); delete from public.categories where id = p_id; end $$;

create or replace function public.admin_list_orders(p_token text, p_from timestamptz default null, p_to timestamptz default null) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  perform private.require_admin(p_token);
  return coalesce((select jsonb_agg(to_jsonb(o) order by o.created_at desc) from public.orders o
    where (p_from is null or o.created_at >= p_from) and (p_to is null or o.created_at < p_to)), '[]'::jsonb);
end $$;

create or replace function public.admin_get_order(p_token text, p_key text) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  perform private.require_admin(p_token);
  return (select to_jsonb(o) from public.orders o where o.id::text = p_key or upper(o.order_no) = upper(p_key) limit 1);
end $$;

-- book an online order: deduct stock, issue invoice number
create or replace function public.admin_confirm_order(p_token text, p_id uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare o record;
begin
  perform private.require_admin(p_token);
  select * into o from public.orders where id = p_id for update;
  if not found then raise exception 'Order not found'; end if;
  if o.status = 'cancelled' then raise exception 'Order is cancelled'; end if;
  if not o.stock_deducted then perform private.apply_stock(o.items, -1); end if;
  update public.orders set stock_deducted = true,
    status = case when status = 'pending' then 'confirmed' else status end,
    confirmed_at = coalesce(confirmed_at, now()),
    invoice_no = coalesce(invoice_no, 'INV-' || to_char(now(),'YYYY') || '-' || lpad(nextval('public.invoice_no_seq')::text, 4, '0')),
    status_history = case when status = 'pending' then status_history || jsonb_build_object('status','confirmed','at',now()) else status_history end
  where id = p_id returning * into o;
  return to_jsonb(o);
end $$;

create or replace function public.admin_update_order(p_token text, p_id uuid, p jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare o record; ns text;
begin
  perform private.require_admin(p_token);
  select * into o from public.orders where id = p_id for update;
  if not found then raise exception 'Order not found'; end if;
  ns := coalesce(p->>'status', o.status);
  if ns <> o.status then
    if ns = 'cancelled' and o.stock_deducted then
      perform private.apply_stock(o.items, 1);
      update public.orders set stock_deducted = false where id = p_id;
    elsif ns in ('confirmed','shipped','out_for_delivery','delivered') and not o.stock_deducted then
      perform public.admin_confirm_order(p_token, p_id);
    end if;
    update public.orders set status = ns,
      status_history = status_history || jsonb_build_object('status', ns, 'at', now(), 'note', p->>'note')
    where id = p_id;
  end if;
  update public.orders set
    payment_status = coalesce(p->>'payment_status', payment_status),
    payment_mode = coalesce(p->>'payment_mode', payment_mode),
    courier_name = coalesce(p->>'courier_name', courier_name),
    tracking_no = coalesce(p->>'tracking_no', tracking_no),
    notes = coalesce(p->>'notes', notes)
  where id = p_id returning * into o;
  return to_jsonb(o);
end $$;

-- create an order from the admin panel (offline sale or WhatsApp message) – booked immediately
create or replace function public.admin_create_order(p_token text, p jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare items jsonb; it jsonb; sub numeric := 0; o record; src text := coalesce(p->>'source','offline');
  c_id uuid; c_user text; c_pw text; c_new boolean := false;
begin
  perform private.require_admin(p_token);
  if jsonb_array_length(coalesce(p->'items','[]'::jsonb)) = 0 then raise exception 'Add at least one item'; end if;
  items := private.price_items(p->'items');
  for it in select * from jsonb_array_elements(items) loop sub := sub + (it->>'price')::numeric * (it->>'qty')::int; end loop;
  if length(private.norm_phone(p->>'phone')) = 10 then
    select u.customer_id, u.username, u.password, u.is_new into c_id, c_user, c_pw, c_new
      from private.upsert_customer(coalesce(nullif(p->>'name',''),'Walk-in Customer'), p->>'phone', p->>'email', p->>'address') u;
  end if;
  perform private.apply_stock(items, -1);
  insert into public.orders(customer_id, customer_name, phone, email, address, items, subtotal, discount, shipping, total, status, source,
    stock_deducted, payment_status, payment_mode, notes, confirmed_at, invoice_no, status_history)
  values (c_id, coalesce(nullif(p->>'name',''),'Walk-in Customer'), coalesce(private.norm_phone(p->>'phone'),''), nullif(p->>'email',''), p->>'address',
    items, sub, coalesce((p->>'discount')::numeric,0), coalesce((p->>'shipping')::numeric,0),
    sub - coalesce((p->>'discount')::numeric,0) + coalesce((p->>'shipping')::numeric,0),
    case when src = 'offline' then 'delivered' else 'confirmed' end, src, true,
    coalesce(p->>'payment_status', case when src='offline' then 'paid' else 'unpaid' end), p->>'payment_mode', p->>'notes', now(),
    'INV-' || to_char(now(),'YYYY') || '-' || lpad(nextval('public.invoice_no_seq')::text, 4, '0'),
    jsonb_build_array(jsonb_build_object('status', case when src = 'offline' then 'delivered' else 'confirmed' end, 'at', now())))
  returning * into o;
  return to_jsonb(o) || jsonb_build_object('username', c_user, 'password', c_pw, 'is_new_customer', c_new);
end $$;

create or replace function public.admin_list_reviews(p_token text) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  perform private.require_admin(p_token);
  return coalesce((select jsonb_agg(to_jsonb(r) || jsonb_build_object('product_name', p.name, 'product_image', p.images[1]) order by r.created_at desc)
    from public.reviews r join public.products p on p.id = r.product_id), '[]'::jsonb);
end $$;

create or replace function public.admin_update_review(p_token text, p_id uuid, p jsonb) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform private.require_admin(p_token);
  update public.reviews set customer_name = coalesce(p->>'customer_name', customer_name), rating = coalesce((p->>'rating')::int, rating),
    comment = coalesce(p->>'comment', comment), is_visible = coalesce((p->>'is_visible')::boolean, is_visible) where id = p_id;
end $$;

create or replace function public.admin_delete_review(p_token text, p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin perform private.require_admin(p_token); delete from public.reviews where id = p_id; end $$;

create or replace function public.admin_list_customers(p_token text) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  perform private.require_admin(p_token);
  return coalesce((select jsonb_agg(jsonb_build_object('id', c.id, 'name', c.name, 'phone', c.phone, 'email', c.email, 'address', c.address,
    'username', c.username, 'created_at', c.created_at,
    'orders', (select count(*) from public.orders o where o.customer_id = c.id and o.status <> 'cancelled'),
    'spent', (select coalesce(sum(total),0) from public.orders o where o.customer_id = c.id and o.status <> 'cancelled' and o.stock_deducted))
    order by c.created_at desc) from public.customers c), '[]'::jsonb);
end $$;

create or replace function public.admin_reset_customer_password(p_token text, p_id uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare c record; pw text;
begin
  perform private.require_admin(p_token);
  select * into c from public.customers where id = p_id;
  pw := private.gen_password(c.name);
  update public.customers set password_hash = extensions.crypt(pw, extensions.gen_salt('bf')) where id = p_id;
  return jsonb_build_object('username', c.username, 'password', pw, 'email', c.email, 'name', c.name, 'phone', c.phone);
end $$;

create or replace function public.admin_get_settings(p_token text) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  perform private.require_admin(p_token);
  return coalesce((select jsonb_object_agg(key, value) from public.settings), '{}'::jsonb);
end $$;

create or replace function public.admin_save_setting(p_token text, p_key text, p_value jsonb) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform private.require_admin(p_token);
  insert into public.settings(key, value, updated_at) values (p_key, p_value, now())
  on conflict (key) do update set value = excluded.value, updated_at = now();
end $$;

-- permissions
revoke all on all functions in schema private from public, anon, authenticated;
grant execute on function public.place_order(jsonb), public.add_review(uuid,text,int,text), public.customer_login(text,text),
  public.customer_orders(text), public.public_store_info(), public.internal_get_settings(text),
  public.admin_login(text,text), public.admin_check(text), public.admin_logout(text), public.admin_change_password(text,text,text),
  public.admin_list_products(text), public.admin_upsert_product(text,jsonb), public.admin_delete_product(text,uuid),
  public.admin_update_stock(text,uuid,jsonb), public.admin_upsert_category(text,jsonb), public.admin_delete_category(text,int),
  public.admin_list_orders(text,timestamptz,timestamptz), public.admin_get_order(text,text), public.admin_confirm_order(text,uuid),
  public.admin_update_order(text,uuid,jsonb), public.admin_create_order(text,jsonb), public.admin_list_reviews(text),
  public.admin_update_review(text,uuid,jsonb), public.admin_delete_review(text,uuid), public.admin_list_customers(text),
  public.admin_reset_customer_password(text,uuid), public.admin_get_settings(text), public.admin_save_setting(text,text,jsonb)
  to anon, authenticated;
