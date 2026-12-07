-- Apply after the sales tables, staff memberships and original RPCs exist.
BEGIN;

CREATE OR REPLACE FUNCTION public.record_inventory_sale(
    p_academy_id uuid, p_inventory_item_id uuid, p_quantity integer,
    p_unit_price integer, p_amount integer, p_item_name text, p_category text,
    p_payment_method public.payment_method, p_date date, p_notes text DEFAULT NULL
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public, pg_temp
AS $function$
DECLARE
    actor_academy uuid;
    current_qty integer;
    new_sale_id uuid;
BEGIN
    -- Match the sales INSERT policy. Hold the membership through the stock write.
    SELECT s.academy_id INTO actor_academy
    FROM public.staff_members AS s
    WHERE s.user_id = auth.uid()
      AND s.status = 'active'
      AND s.academy_id = p_academy_id
      AND s.role IN ('owner', 'manager', 'accountant', 'receptionist')
    FOR SHARE;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'Not authorized to record inventory sales for this academy'
            USING ERRCODE = '42501';
    END IF;

    IF p_quantity IS NULL OR p_quantity <= 0 THEN
        RAISE EXCEPTION 'Sale quantity must be positive' USING ERRCODE = '22023';
    END IF;

    SELECT quantity INTO current_qty
    FROM public.inventory_items
    WHERE id = p_inventory_item_id AND academy_id = actor_academy
    FOR UPDATE;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'Inventory item not found or does not belong to this academy';
    END IF;
    IF current_qty < p_quantity THEN
        RAISE EXCEPTION 'Insufficient stock: % available, % requested', current_qty, p_quantity;
    END IF;

    UPDATE public.inventory_items
    SET quantity = quantity - p_quantity
    WHERE id = p_inventory_item_id AND academy_id = actor_academy;

    INSERT INTO public.sales (
        academy_id, sale_type, item_name, category, inventory_item_id, quantity,
        unit_price, amount, payment_method, date, notes
    ) VALUES (
        actor_academy, 'inventory', p_item_name, p_category, p_inventory_item_id,
        p_quantity, p_unit_price, p_amount, p_payment_method, p_date, p_notes
    )
    RETURNING id INTO new_sale_id;
    RETURN new_sale_id;
END;
$function$;

CREATE OR REPLACE FUNCTION public.reverse_inventory_sale(p_academy_id uuid, p_sale_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public, pg_temp
AS $function$
DECLARE
    actor_academy uuid;
    v_sale public.sales%ROWTYPE;
BEGIN
    -- Reversal is used by the sales UPDATE and DELETE actions.
    SELECT s.academy_id INTO actor_academy
    FROM public.staff_members AS s
    WHERE s.user_id = auth.uid()
      AND s.status = 'active'
      AND s.academy_id = p_academy_id
      AND s.role IN ('owner', 'manager', 'accountant')
    FOR SHARE;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'Not authorized to reverse inventory sales for this academy'
            USING ERRCODE = '42501';
    END IF;

    SELECT * INTO v_sale
    FROM public.sales
    WHERE id = p_sale_id AND academy_id = actor_academy AND sale_type = 'inventory'
    FOR UPDATE;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'Inventory sale % not found', p_sale_id;
    END IF;

    UPDATE public.inventory_items
    SET quantity = quantity + v_sale.quantity
    WHERE id = v_sale.inventory_item_id AND academy_id = actor_academy;
END;
$function$;

REVOKE EXECUTE ON FUNCTION
    public.record_inventory_sale(uuid, uuid, integer, integer, integer, text, text, public.payment_method, date, text),
    public.reverse_inventory_sale(uuid, uuid)
FROM PUBLIC, anon, service_role;

GRANT EXECUTE ON FUNCTION
    public.record_inventory_sale(uuid, uuid, integer, integer, integer, text, text, public.payment_method, date, text),
    public.reverse_inventory_sale(uuid, uuid)
TO authenticated;

COMMIT;
