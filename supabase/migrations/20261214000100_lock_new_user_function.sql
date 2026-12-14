-- The sign-up trigger function must only run from the trigger, never through
-- the public API. Flagged by the Supabase security advisor.
revoke execute on function public.handle_new_user() from public, anon, authenticated;
