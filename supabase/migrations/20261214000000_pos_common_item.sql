-- =====================================================================
-- Artículo común en POS: líneas sin variant_id (nombre + precio libre).
-- No descuenta inventario. Solo permitido en channel = 'pos'.
-- =====================================================================

create or replace function public.create_order(p jsonb)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_channel public.order_channel := coalesce((p ->> 'channel')::public.order_channel, 'online');
  v_currency public.currency_code := coalesce((p ->> 'currency')::public.currency_code, 'MXN');
  v_method public.payment_method := coalesce((p ->> 'payment_method')::public.payment_method, 'cash');
  v_delivery text;
  v_settings public.store_settings%rowtype;
  v_rate numeric;
  v_order_id uuid;
  v_item jsonb;
  v_pay jsonb;
  v_qty int;
  v_variant public.product_variants%rowtype;
  v_product public.products%rowtype;
  v_coupon public.coupons%rowtype;
  v_unit numeric;
  v_cost numeric;
  v_item_id uuid;
  v_subtotal numeric := 0;
  v_subtotal_mxn numeric;
  v_discount numeric := 0;
  v_shipping numeric := 0;
  v_base numeric;
  v_fee numeric := 0;
  v_total numeric;
  v_paid numeric := 0;
  v_received numeric;
  v_pay_method public.payment_method;
  v_pay_currency public.currency_code;
  v_pay_amount numeric;
  v_pay_fee numeric;
  v_fixed numeric;
  v_result public.orders%rowtype;
  v_common_name text;
  v_variant_id uuid;
begin
  if v_channel = 'pos' and not public.is_staff() then
    raise exception 'No autorizado' using errcode = '42501';
  end if;
  if jsonb_array_length(coalesce(p -> 'items', '[]'::jsonb)) = 0 then
    raise exception 'El carrito está vacío';
  end if;

  select * into v_settings from public.store_settings where id = 1;
  v_rate := v_settings.exchange_rate;
  v_delivery := coalesce(p ->> 'delivery_method', case when v_channel = 'pos' then 'pickup' else 'shipping' end);

  if v_channel = 'online' then
    if nullif(trim(p ->> 'customer_name'), '') is null or nullif(trim(p ->> 'customer_phone'), '') is null then
      raise exception 'Nombre y teléfono son obligatorios';
    end if;
    if v_method = 'mixed'
      or (v_method = 'cash' and not v_settings.cash_enabled)
      or (v_method = 'transfer' and not v_settings.transfer_enabled)
      or (v_method = 'mercadopago' and not v_settings.mercadopago_enabled) then
      raise exception 'Método de pago no disponible';
    end if;
  end if;

  insert into public.orders (
    channel, status, customer_id, customer_name, customer_email, customer_phone,
    delivery_method, shipping_address, currency, exchange_rate, payment_method,
    payment_status, notes, cashier_id, cash_session_id
  ) values (
    v_channel,
    case when v_channel = 'pos' then 'completed'::public.order_status else 'pending'::public.order_status end,
    case when v_channel = 'pos' then nullif(p ->> 'customer_id', '')::uuid else auth.uid() end,
    nullif(trim(p ->> 'customer_name'), ''),
    nullif(trim(p ->> 'customer_email'), ''),
    nullif(trim(p ->> 'customer_phone'), ''),
    v_delivery,
    p -> 'shipping_address',
    v_currency,
    v_rate,
    v_method,
    case when v_channel = 'pos' then 'paid'::public.payment_status else 'pending'::public.payment_status end,
    nullif(trim(p ->> 'notes'), ''),
    case when v_channel = 'pos' then auth.uid() end,
    case when v_channel = 'pos' then nullif(p ->> 'cash_session_id', '')::uuid end
  ) returning id into v_order_id;

  perform set_config('shoppely.reason', 'sale', true);
  perform set_config('shoppely.order_id', v_order_id::text, true);
  perform set_config('shoppely.note', '', true);

  for v_item in select * from jsonb_array_elements(p -> 'items') loop
    v_qty := (v_item ->> 'quantity')::int;
    if v_qty is null or v_qty <= 0 then
      raise exception 'Cantidad inválida';
    end if;

    v_variant_id := nullif(v_item ->> 'variant_id', '')::uuid;

    -- Artículo común (solo POS): nombre + precio, sin inventario.
    if v_variant_id is null then
      if v_channel <> 'pos' then
        raise exception 'Los artículos comunes solo se permiten en el POS';
      end if;
      v_common_name := nullif(trim(v_item ->> 'name'), '');
      v_unit := (v_item ->> 'unit_price')::numeric;
      if v_common_name is null then
        raise exception 'El artículo común necesita un nombre';
      end if;
      if v_unit is null or v_unit < 0 then
        raise exception 'Precio inválido en artículo común';
      end if;

      insert into public.order_items (order_id, product_id, variant_id, product_name, variant_name, sku, image_url, quantity, unit_price, line_total)
      values (v_order_id, null, null, v_common_name, 'Artículo común', null, null, v_qty, v_unit, v_unit * v_qty)
      returning id into v_item_id;

      insert into public.order_item_costs (order_item_id, unit_cost_mxn) values (v_item_id, 0);
      v_subtotal := v_subtotal + v_unit * v_qty;
      continue;
    end if;

    select * into v_variant from public.product_variants where id = v_variant_id for update;
    if not found or not v_variant.active then
      raise exception 'Un producto del carrito ya no está disponible';
    end if;
    select * into v_product from public.products where id = v_variant.product_id;
    if v_channel = 'online' and not v_product.active then
      raise exception '% ya no está disponible', v_product.name;
    end if;
    if v_variant.stock < v_qty then
      raise exception 'Stock insuficiente de % (%): quedan %', v_product.name, v_variant.name, v_variant.stock;
    end if;

    if v_currency = 'MXN' then
      v_unit := coalesce(v_variant.price_mxn, v_product.price_mxn);
    else
      v_unit := coalesce(v_variant.price_usd, v_product.price_usd,
                         round(coalesce(v_variant.price_mxn, v_product.price_mxn) / v_rate, 2));
    end if;

    update public.product_variants set stock = stock - v_qty where id = v_variant.id;

    insert into public.order_items (order_id, product_id, variant_id, product_name, variant_name, sku, image_url, quantity, unit_price, line_total)
    values (v_order_id, v_product.id, v_variant.id, v_product.name, v_variant.name, v_variant.sku, v_product.images[1], v_qty, v_unit, v_unit * v_qty)
    returning id into v_item_id;

    select cost_mxn into v_cost from public.product_costs where product_id = v_product.id;
    insert into public.order_item_costs (order_item_id, unit_cost_mxn) values (v_item_id, coalesce(v_cost, 0));

    v_subtotal := v_subtotal + v_unit * v_qty;
  end loop;

  v_subtotal_mxn := case when v_currency = 'MXN' then v_subtotal else v_subtotal * v_rate end;

  if nullif(trim(p ->> 'coupon_code'), '') is not null then
    select * into v_coupon from public.coupons
    where upper(code) = upper(trim(p ->> 'coupon_code'))
      and active
      and (starts_at is null or starts_at <= now())
      and (ends_at is null or ends_at >= now())
      and (max_uses is null or used_count < max_uses)
    for update;
    if not found then
      raise exception 'Cupón inválido o vencido';
    end if;
    if v_subtotal_mxn < coalesce(v_coupon.min_subtotal_mxn, 0) then
      raise exception 'El cupón requiere una compra mínima de $% MXN', v_coupon.min_subtotal_mxn;
    end if;
    if v_coupon.kind = 'percent' then
      v_discount := round(v_subtotal * least(v_coupon.value, 100) / 100, 2);
    else
      v_discount := case when v_currency = 'MXN' then v_coupon.value else round(v_coupon.value / v_rate, 2) end;
    end if;
    update public.coupons set used_count = used_count + 1 where id = v_coupon.id;
  end if;

  if v_channel = 'pos' then
    v_discount := v_discount + greatest(coalesce((p ->> 'discount_amount')::numeric, 0), 0);
  end if;
  v_discount := least(v_discount, v_subtotal);

  if v_channel = 'online' and v_delivery = 'shipping'
     and (v_settings.free_shipping_min_mxn is null or v_subtotal_mxn < v_settings.free_shipping_min_mxn) then
    v_shipping := case when v_currency = 'MXN' then v_settings.shipping_fee_mxn
                       else round(v_settings.shipping_fee_mxn / v_rate, 2) end;
  end if;

  v_base := v_subtotal - v_discount + v_shipping;

  if v_channel = 'online' and v_method = 'mercadopago' and v_settings.mp_fee_online_enabled then
    v_fixed := case when v_currency = 'MXN' then v_settings.mp_fee_online_fixed_mxn else v_settings.mp_fee_online_fixed_mxn / v_rate end;
    v_fee := public.mp_gross(v_base, v_settings.mp_fee_online_percent, v_fixed, v_settings.mp_fee_iva) - v_base;
  end if;

  if v_channel = 'pos' then
    if jsonb_array_length(coalesce(p -> 'payments', '[]'::jsonb)) = 0 then
      p := jsonb_set(p, '{payments}', jsonb_build_array(jsonb_build_object(
        'method', v_method,
        'amount', case when v_method = 'mercadopago' and v_settings.mp_fee_pos_enabled
                       then public.mp_gross(v_base, v_settings.mp_fee_pos_percent,
                              case when v_currency = 'MXN' then v_settings.mp_fee_pos_fixed_mxn else v_settings.mp_fee_pos_fixed_mxn / v_rate end,
                              v_settings.mp_fee_iva)
                       else v_base end,
        'currency', v_currency,
        'reference', p ->> 'payment_reference')));
    end if;
    for v_pay in select * from jsonb_array_elements(p -> 'payments') loop
      v_pay_method := (v_pay ->> 'method')::public.payment_method;
      v_pay_currency := coalesce((v_pay ->> 'currency')::public.currency_code, v_currency);
      v_pay_amount := (v_pay ->> 'amount')::numeric;
      if v_pay_amount is null or v_pay_amount <= 0 then
        raise exception 'Monto de pago inválido';
      end if;

      insert into public.order_payments (order_id, method, amount, currency, reference, received_by)
      values (v_order_id, v_pay_method, v_pay_amount, v_pay_currency, nullif(v_pay ->> 'reference', ''), auth.uid());

      v_pay_fee := 0;
      if v_pay_method = 'mercadopago' and v_settings.mp_fee_pos_enabled then
        v_fixed := case when v_pay_currency = 'MXN' then v_settings.mp_fee_pos_fixed_mxn else v_settings.mp_fee_pos_fixed_mxn / v_rate end;
        v_pay_fee := public.mp_fee_of(v_pay_amount, v_settings.mp_fee_pos_percent, v_fixed, v_settings.mp_fee_iva);
      end if;

      v_paid := v_paid + case
        when v_pay_currency = v_currency then v_pay_amount
        when v_currency = 'MXN' then v_pay_amount * v_rate
        else v_pay_amount / v_rate
      end;
      v_fee := v_fee + case
        when v_pay_currency = v_currency then v_pay_fee
        when v_currency = 'MXN' then v_pay_fee * v_rate
        else v_pay_fee / v_rate
      end;
    end loop;
    v_fee := round(v_fee, 2);
    if v_paid + 0.01 < v_base + v_fee then
      raise exception 'El pago está incompleto: faltan %', round(v_base + v_fee - v_paid, 2);
    end if;
    v_received := nullif(p ->> 'amount_received', '')::numeric;
  end if;

  v_total := v_base + v_fee;

  update public.orders set
    subtotal = v_subtotal,
    discount = v_discount,
    shipping = v_shipping,
    payment_fee = v_fee,
    total = v_total,
    total_mxn = case when v_currency = 'MXN' then v_total else round(v_total * v_rate, 2) end,
    coupon_code = case when v_coupon.id is not null then v_coupon.code end,
    amount_received = v_received,
    change_given = case when v_received is not null then greatest(v_received - v_total, 0) end,
    paid_at = case when v_channel = 'pos' then now() end
  where id = v_order_id
  returning * into v_result;

  insert into public.order_status_history (order_id, status, note, changed_by)
  values (v_order_id, v_result.status, case when v_channel = 'pos' then 'Venta en tienda' else 'Pedido recibido' end, auth.uid());

  perform set_config('shoppely.reason', '', true);
  perform set_config('shoppely.order_id', '', true);

  return jsonb_build_object(
    'id', v_result.id,
    'folio', v_result.folio,
    'public_token', v_result.public_token,
    'total', v_result.total,
    'payment_fee', v_result.payment_fee,
    'currency', v_result.currency,
    'change_given', v_result.change_given
  );
end $$;
