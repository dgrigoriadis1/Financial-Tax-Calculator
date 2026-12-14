-- Feedback from any page, for Dimitri to read. Anyone may send it; nobody can
-- read it back through the app (only Dimitri, in the Supabase dashboard).
create table public.feedback (
  id uuid primary key default gen_random_uuid(),
  user_id uuid default auth.uid() references auth.users (id) on delete set null,
  page text check (page is null or char_length(page) <= 200),
  locale text not null check (locale in ('en', 'fr')),
  message text not null check (char_length(message) between 1 and 2000),
  created_at timestamptz not null default now()
);

alter table public.feedback enable row level security;

-- Signed-out visitors send anonymously; signed-in people can only attach their own id.
create policy "feedback: anyone can send, only as themselves" on public.feedback
  for insert to anon, authenticated
  with check (user_id is null or user_id = (select auth.uid()));

revoke all on public.feedback from anon, authenticated;
grant insert on public.feedback to anon, authenticated;
