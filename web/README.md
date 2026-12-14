# Anna web app

```bash
cd web
npm install
cp .env.example .env.local   # add the Supabase URL and publishable key
npm run dev                  # http://localhost:3000
npm run check                # typecheck + tests + production build
```

Without Supabase settings the site still runs; sign-in and saving are simply switched off.

Database: apply `supabase/migrations/*.sql` to the Supabase project (Supabase CLI `supabase db push`, or the SQL editor).

Vercel: import the repository and set **Root Directory** to `web`. Add the two `NEXT_PUBLIC_SUPABASE_*` variables.
