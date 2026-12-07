ALTER TABLE public.enquiries
    ADD COLUMN enrolled_at timestamptz;

CREATE FUNCTION public.enroll_student_from_enquiry(p_enquiry_id uuid, p_student jsonb)
RETURNS uuid
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $$
DECLARE
    v_academy_id uuid := public.get_my_academy_id();
    v_student public.students;
    v_student_id uuid;
BEGIN
    IF v_academy_id IS NULL OR public.get_my_role() IS NULL
        OR public.get_my_role() NOT IN ('owner', 'manager', 'receptionist') THEN
        RAISE EXCEPTION 'Not authorized to enroll students' USING ERRCODE = '42501';
    END IF;

    -- This update claims the enquiry. A failed student insert rolls it back.
    UPDATE public.enquiries
    SET enrolled_at = now()
    WHERE id = p_enquiry_id AND academy_id = v_academy_id AND enrolled_at IS NULL;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'This enquiry is no longer available for enrollment' USING ERRCODE = 'P0002';
    END IF;

    v_student := jsonb_populate_record(NULL::public.students, p_student);

    INSERT INTO public.students (
        academy_id, name, phone, alternate_phone, guardian_name, address, email,
        enroll_days, batch_id, fees, joining_date, status, date_of_birth, enrollment_source, internal_notes
    )
    VALUES (
        v_academy_id, v_student.name, v_student.phone, v_student.alternate_phone, v_student.guardian_name,
        v_student.address, v_student.email, v_student.enroll_days, v_student.batch_id, v_student.fees,
        v_student.joining_date, 'active', v_student.date_of_birth, v_student.enrollment_source, v_student.internal_notes
    )
    RETURNING id INTO v_student_id;

    RETURN v_student_id;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.enroll_student_from_enquiry(uuid, jsonb) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.enroll_student_from_enquiry(uuid, jsonb) TO authenticated;



