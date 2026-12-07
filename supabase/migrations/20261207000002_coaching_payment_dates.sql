CREATE FUNCTION public.guard_coaching_payment_date() RETURNS trigger
LANGUAGE plpgsql SET search_path = '' AS $$
BEGIN
  IF NEW.date > (statement_timestamp() AT TIME ZONE 'Asia/Kolkata')::date THEN
    RAISE EXCEPTION 'Payment date cannot be in the future';
  END IF;
  IF TG_OP = 'UPDATE' AND NEW.date IS DISTINCT FROM OLD.date THEN
    IF NEW.payment_type = 'due_clearance' THEN
      PERFORM 1 FROM public.student_payments WHERE id = NEW.settles_payment_id FOR UPDATE;
      IF NEW.date < (SELECT date FROM public.student_payments WHERE id = NEW.settles_payment_id) THEN
        RAISE EXCEPTION 'Clearance date cannot precede the original receipt date';
      END IF;
    ELSIF EXISTS (SELECT 1 FROM public.student_payments WHERE settles_payment_id = NEW.id AND status <> 'deleted' AND date < NEW.date) THEN
      RAISE EXCEPTION 'Original receipt date cannot follow its clearance';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER tr_guard_coaching_payment_date BEFORE INSERT OR UPDATE OF date ON public.student_payments
FOR EACH ROW EXECUTE FUNCTION public.guard_coaching_payment_date();

-- Validate settlement chronology while the accounting trigger holds the original row lock.
CREATE OR REPLACE FUNCTION public.apply_student_due_clearance()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  target public.student_payments%ROWTYPE;
  previous_authorization text;
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF NEW.payment_type <> 'due_clearance' THEN RETURN NEW; END IF;
    IF NEW.status <> 'active' OR NEW.amount <= 0 OR NEW.settles_payment_id IS NULL
       OR NEW.remaining_amount <> 0 OR NEW.payment_method IS NULL THEN
      RAISE EXCEPTION 'Clearance requires an active positive receipt, original receipt, and payment mode';
    END IF;
    SELECT * INTO target FROM public.student_payments WHERE id = NEW.settles_payment_id FOR UPDATE;
    IF NOT FOUND OR target.student_id <> NEW.student_id OR target.academy_id <> NEW.academy_id
       OR target.payment_type = 'due_clearance' OR target.status = 'deleted' THEN
      RAISE EXCEPTION 'Original receipt is missing or not eligible for clearance';
    END IF;
    IF NEW.date < target.date THEN
      RAISE EXCEPTION 'Clearance date cannot precede the original receipt date';
    END IF;
    IF NEW.amount <> target.remaining_amount THEN
      RAISE EXCEPTION 'Outstanding balance changed. Refresh and try again.';
    END IF;
    previous_authorization := current_setting('app.due_clearance_balance_change', true);
    PERFORM set_config('app.due_clearance_balance_change', 'authorized', true);
    UPDATE public.student_payments SET remaining_amount = remaining_amount - NEW.amount WHERE id = target.id;
    PERFORM set_config('app.due_clearance_balance_change', COALESCE(previous_authorization, ''), true);
    RETURN NEW;
  END IF;
  IF OLD.payment_type = 'due_clearance' THEN
    IF NEW.status IS DISTINCT FROM OLD.status THEN
      IF NOT ((OLD.status = 'active' AND NEW.status = 'inactive')
              OR (OLD.status IN ('active', 'inactive') AND NEW.status = 'deleted')) THEN
        RAISE EXCEPTION 'Invalid due clearance status change';
      END IF;
      IF NEW.status = 'deleted' THEN
        SELECT * INTO target FROM public.student_payments WHERE id = OLD.settles_payment_id FOR UPDATE;
        IF NOT FOUND OR target.status = 'deleted' THEN RAISE EXCEPTION 'Original receipt is unavailable'; END IF;
        previous_authorization := current_setting('app.due_clearance_balance_change', true);
        PERFORM set_config('app.due_clearance_balance_change', 'authorized', true);
        UPDATE public.student_payments SET remaining_amount = remaining_amount + OLD.amount WHERE id = target.id;
        PERFORM set_config('app.due_clearance_balance_change', COALESCE(previous_authorization, ''), true);
      END IF;
    END IF;
  ELSIF NEW.status = 'deleted' AND OLD.status IS DISTINCT FROM NEW.status THEN
    IF EXISTS (SELECT 1 FROM public.student_payments
               WHERE settles_payment_id = OLD.id AND payment_type = 'due_clearance' AND status <> 'deleted') THEN
      RAISE EXCEPTION 'Void active due clearances before voiding their original receipt';
    END IF;
  END IF;
  RETURN NEW;
END;
$function$;
