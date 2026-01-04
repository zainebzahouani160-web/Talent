-- Improve SECURITY DEFINER functions with additional authorization checks
-- Using CREATE OR REPLACE to avoid breaking dependent RLS policies

-- Improved has_role function: Only allows checking own roles or admin checking others
CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role app_role)
RETURNS boolean
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  caller_id uuid;
  caller_is_admin boolean;
BEGIN
  -- Get the caller's user ID
  caller_id := auth.uid();
  
  -- If no authenticated user, deny access
  IF caller_id IS NULL THEN
    RETURN FALSE;
  END IF;
  
  -- Allow users to check their own roles freely
  IF _user_id = caller_id THEN
    RETURN EXISTS (
      SELECT 1
      FROM public.user_roles
      WHERE user_id = _user_id
        AND role = _role
    );
  END IF;
  
  -- For checking other users' roles, verify caller is admin
  SELECT EXISTS (
    SELECT 1 
    FROM public.user_roles 
    WHERE user_id = caller_id AND role = 'admin'
  ) INTO caller_is_admin;
  
  IF NOT caller_is_admin THEN
    -- Non-admin trying to check another user's role - deny but return false instead of error
    -- to avoid information leakage
    RETURN FALSE;
  END IF;
  
  -- Admin can check any user's roles
  RETURN EXISTS (
    SELECT 1
    FROM public.user_roles
    WHERE user_id = _user_id
      AND role = _role
  );
END;
$$;

-- Improved get_user_roles function: Only allows getting own roles or admin getting others
CREATE OR REPLACE FUNCTION public.get_user_roles(_user_id uuid)
RETURNS app_role[]
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  caller_id uuid;
  caller_is_admin boolean;
BEGIN
  -- Get the caller's user ID
  caller_id := auth.uid();
  
  -- If no authenticated user, return empty array
  IF caller_id IS NULL THEN
    RETURN ARRAY[]::app_role[];
  END IF;
  
  -- Allow users to get their own roles freely
  IF _user_id = caller_id THEN
    RETURN (
      SELECT COALESCE(ARRAY_AGG(role), ARRAY[]::app_role[])
      FROM public.user_roles
      WHERE user_id = _user_id
    );
  END IF;
  
  -- For getting other users' roles, verify caller is admin
  SELECT EXISTS (
    SELECT 1 
    FROM public.user_roles 
    WHERE user_id = caller_id AND role = 'admin'
  ) INTO caller_is_admin;
  
  IF NOT caller_is_admin THEN
    -- Non-admin trying to get another user's roles - return empty array
    -- to avoid information leakage
    RETURN ARRAY[]::app_role[];
  END IF;
  
  -- Admin can get any user's roles
  RETURN (
    SELECT COALESCE(ARRAY_AGG(role), ARRAY[]::app_role[])
    FROM public.user_roles
    WHERE user_id = _user_id
  );
END;
$$;

-- Add comment explaining the security design
COMMENT ON FUNCTION public.has_role IS 'Securely checks if a user has a specific role. Users can only check their own roles unless they are an admin.';
COMMENT ON FUNCTION public.get_user_roles IS 'Securely retrieves all roles for a user. Users can only get their own roles unless they are an admin.';