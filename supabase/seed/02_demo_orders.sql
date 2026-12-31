do $$
declare
  names text[] := array['Priya Patel','Riya Shah','Kinjal Desai','Hetal Mehta','Neha Joshi','Pooja Trivedi','Dhara Parmar','Krupa Bhatt','Mansi Vyas','Jinal Thakkar','Foram Pandya','Nidhi Rana','Khushbu Soni','Bhavna Chauhan','Ami Modi'];
  areas text[] := array['Alkapuri, Vadodara 390007','Manjalpur, Vadodara 390011','Gotri, Vadodara 390021','Karelibaug, Vadodara 390018','Waghodia Road, Vadodara 390019','Tarsali, Vadodara 390009','Akota, Vadodara 390020','Satellite, Ahmedabad 380015','Adajan, Surat 395009','Anand 388001'];
  socs text[] := array['Shreeji','Sundaram','Vrundavan','Shivam','Gokuldham'];
  comments text[] := array['Loved the fabric and fitting. Exactly like the photos!','Beautiful colour, got so many compliments at the function.','Very comfortable for daily office wear.','Stitching quality is very good. Will order again.','Nice product, dupatta could be a bit longer.','Perfect fit in M size. Quick delivery in Vadodara.','Good quality for the price.','Colour slightly darker than the photo but still nice.','Elegant design, my mother loved it.','Fabric is soft and breathable.'];
  ratings int[] := array[5,5,4,5,4,5,4,3,5,4];
  flow text[] := array['confirmed','shipped','out_for_delivery','delivered'];
  i int; d int; n int; c record; p record; items jsonb; sub numeric; src text; st text; booked boolean; paid text; disc numeric; hist jsonb; inv int := 0; sz text; r int; j int; base timestamptz;
begin
  perform setseed(0.42);
  for i in 1..array_length(names,1) loop
    insert into public.customers(name, phone, email, address, username, password_hash, created_at)
    values (names[i], '98765' || lpad((43210 + i*7)::text, 5, '0'),
      lower(split_part(names[i],' ',1)) || '.' || lower(split_part(names[i],' ',2)) || '@example.com',
      (10 + i*3) || ', ' || socs[1 + i % 5] || ' Society, ' || areas[1 + i % 10],
      '98765' || lpad((43210 + i*7)::text, 5, '0'), extensions.crypt('demo1234', extensions.gen_salt('bf')), now() - interval '100 days');
  end loop;

  for d in reverse 90..1 loop
    n := (array[0,0,1,1,1,2])[1 + floor(random()*6)::int];
    for j in 1..n loop
      select * into c from public.customers order by random() limit 1;
      items := '[]'::jsonb; sub := 0;
      for r in 1..(case when random() < 0.25 then 2 else 1 end) loop
        -- products with photos sell more
        select * into p from public.products order by (case when cardinality(images) > 0 then random()*0.45 else random() end) limit 1;
        select k into sz from jsonb_object_keys(p.sizes) k order by random() limit 1;
        items := items || jsonb_build_object('product_id', p.id, 'name', p.name, 'size', sz, 'qty', 1, 'price', p.price, 'image', coalesce(p.images[1], ''));
        sub := sub + p.price;
      end loop;
      src := (array['online','online','online','online','online','whatsapp','whatsapp','whatsapp','offline','offline','offline','offline'])[1 + floor(random()*12)::int];
      if d <= 2 then st := case when src = 'online' then 'pending' else 'confirmed' end;
      elsif d <= 5 then st := flow[1 + floor(random()*3)::int];
      else st := (array['delivered','delivered','delivered','delivered','delivered','delivered','delivered','delivered','shipped','cancelled'])[1 + floor(random()*10)::int];
      end if;
      if src = 'offline' and st not in ('pending','cancelled') then st := 'delivered'; end if;
      if src = 'offline' and st = 'pending' then st := 'delivered'; end if;
      booked := st <> 'pending';
      disc := case when src <> 'online' and random() < 0.3 then 100 else 0 end;
      paid := case when st = 'cancelled' then 'unpaid' when st = 'delivered' or src = 'offline' then 'paid' when random() < 0.5 then 'paid' else 'unpaid' end;
      base := now() - (d || ' days')::interval - (floor(random()*10) || ' hours')::interval;
      hist := case when src = 'online' then jsonb_build_array(jsonb_build_object('status','pending','at',base)) else '[]'::jsonb end;
      if st = 'cancelled' then hist := hist || jsonb_build_object('status','cancelled','at', base + interval '5 hours');
      elsif st <> 'pending' then
        for r in 1..array_position(flow, st) loop hist := hist || jsonb_build_object('status', flow[r], 'at', base + (r*18 || ' hours')::interval); end loop;
      end if;
      if booked then inv := inv + 1; end if;
      insert into public.orders(customer_id, customer_name, phone, email, address, items, subtotal, discount, total, status, source, stock_deducted,
        payment_status, payment_mode, invoice_no, status_history, created_at, confirmed_at, courier_name)
      values (c.id, c.name, c.phone, c.email, c.address, items, sub, disc, sub - disc, st, src, booked and st <> 'cancelled',
        paid, case when paid = 'paid' then (array['UPI','Cash','UPI','COD'])[1 + floor(random()*4)::int] end,
        case when booked then 'INV-2026-' || lpad(inv::text, 4, '0') end, hist, base, case when booked then base + interval '2 hours' end,
        case when st in ('shipped','out_for_delivery','delivered') and src <> 'offline' then (array['DTDC','Delhivery','Shree Maruti'])[1 + floor(random()*3)::int] end);
    end loop;
  end loop;
  perform setval('public.invoice_no_seq', inv + 1);

  for p in select * from public.products where cardinality(images) > 0 loop
    for r in 1..(2 + floor(random()*4)::int) loop
      j := 1 + floor(random()*10)::int;
      insert into public.reviews(product_id, customer_name, rating, comment, created_at)
      values (p.id, names[1 + floor(random()*15)::int], ratings[j], comments[j], now() - ((2 + floor(random()*80)) || ' days')::interval);
    end loop;
  end loop;
end $$;
