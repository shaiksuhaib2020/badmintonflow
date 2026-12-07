ALTER TABLE public.custom_expense_categories
    ADD COLUMN archived_at timestamptz;

-- Keep existing names, including legacy case variants, while rejecting new variants.
CREATE INDEX idx_custom_expense_categories_normalized_name
    ON public.custom_expense_categories (academy_id, lower(btrim(name)));

CREATE FUNCTION public.check_custom_expense_category_name()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
DECLARE
    normalized text := lower(btrim(NEW.name));
BEGIN
    IF TG_OP = 'UPDATE' AND NEW.academy_id = OLD.academy_id AND normalized = lower(btrim(OLD.name)) THEN
        RETURN NEW;
    END IF;

    PERFORM pg_advisory_xact_lock(hashtextextended('expense-category:' || NEW.academy_id::text || ':' || normalized, 0));
    IF EXISTS (
        SELECT 1 FROM public.custom_expense_categories
        WHERE academy_id = NEW.academy_id AND lower(btrim(name)) = normalized AND id <> NEW.id
    ) THEN
        RAISE EXCEPTION 'Category already exists' USING ERRCODE = '23505';
    END IF;
    RETURN NEW;
END;
$$;

CREATE TRIGGER tr_custom_expense_category_name
    BEFORE INSERT OR UPDATE OF academy_id, name ON public.custom_expense_categories
    FOR EACH ROW EXECUTE FUNCTION public.check_custom_expense_category_name();
REVOKE EXECUTE ON FUNCTION public.check_custom_expense_category_name() FROM PUBLIC, anon, authenticated;

DROP POLICY IF EXISTS custom_expense_categories_delete ON public.custom_expense_categories;
CREATE POLICY custom_expense_categories_update ON public.custom_expense_categories
    FOR UPDATE TO authenticated
    USING (academy_id = public.get_my_academy_id() AND public.get_my_role() IN ('owner', 'manager'))
    WITH CHECK (academy_id = public.get_my_academy_id() AND public.get_my_role() IN ('owner', 'manager'));

REVOKE ALL ON public.custom_expense_categories FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT (academy_id, name), UPDATE (name, archived_at) ON public.custom_expense_categories TO authenticated;

CREATE TABLE public.custom_inventory_categories (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    academy_id uuid NOT NULL REFERENCES public.academies(id) ON DELETE CASCADE,
    name text NOT NULL CHECK (length(btrim(name)) > 0),
    created_at timestamptz NOT NULL DEFAULT now(),
    archived_at timestamptz
);

CREATE UNIQUE INDEX idx_custom_inventory_categories_normalized_name
    ON public.custom_inventory_categories (academy_id, lower(btrim(name)));

ALTER TABLE public.custom_inventory_categories ENABLE ROW LEVEL SECURITY;

-- Seed a selectable name for each existing custom label per academy.
-- Inventory items and expense entries keep their original category text.
INSERT INTO public.custom_inventory_categories (academy_id, name)
SELECT DISTINCT ON (academy_id, lower(btrim(category))) academy_id, btrim(category)
FROM public.inventory_items
WHERE btrim(category) <> ''
  AND lower(btrim(category)) NOT IN ('racquet sports', 'footwear', 'apparel', 'accessories / miscellaneous')
ORDER BY academy_id, lower(btrim(category)), btrim(category), id;

CREATE POLICY custom_inventory_categories_select ON public.custom_inventory_categories
    FOR SELECT TO authenticated
    USING (academy_id = public.get_my_academy_id() AND public.get_my_role() IN ('owner', 'manager', 'accountant'));
CREATE POLICY custom_inventory_categories_insert ON public.custom_inventory_categories
    FOR INSERT TO authenticated
    WITH CHECK (academy_id = public.get_my_academy_id() AND public.get_my_role() IN ('owner', 'manager'));
CREATE POLICY custom_inventory_categories_update ON public.custom_inventory_categories
    FOR UPDATE TO authenticated
    USING (academy_id = public.get_my_academy_id() AND public.get_my_role() IN ('owner', 'manager'))
    WITH CHECK (academy_id = public.get_my_academy_id() AND public.get_my_role() IN ('owner', 'manager'));

REVOKE ALL ON public.custom_inventory_categories FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT (academy_id, name), UPDATE (name, archived_at) ON public.custom_inventory_categories TO authenticated;
