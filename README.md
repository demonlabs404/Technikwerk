# TechnikWerk — Engineering Diagram Library

A community diagram library for **Electrical** and **Mechanical** engineering. Users can register and submit diagrams; submissions stay private to the submitter/admin until an admin approves them.

## Included
- Responsive public library with category filters and search
- Email/password sign-up and sign-in
- Diagram submissions (PNG, JPG, WEBP, PDF; 10 MB limit)
- Admin review queue with approve/reject actions
- Supabase database, authentication and file storage integration

## Important
This is the deployable starter project, not a live hosted website yet. A Supabase project and a hosting account must be connected before public sign-in, uploads and admin approval work. Never publish a Supabase service-role key in this frontend.

## Setup
1. Create a free project at https://supabase.com.
2. In Supabase → SQL Editor, run the complete `supabase/schema.sql`.
3. In Supabase → Project Settings → API, copy the Project URL and anon/public key.
4. Copy `.env.example` to `.env` and fill:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
5. In Supabase → Authentication → URL Configuration, set your deployed site URL and add its preview URL to Redirect URLs if needed.
6. Create your first account using `demonlabs0101@gmail.com`.
7. Run the final `update public.profiles ...` statement at the bottom of `supabase/schema.sql` after signing up, so that account becomes the admin.
8. Deploy the project to Vercel (https://vercel.com) or Netlify (https://www.netlify.com). Set the same two `VITE_` environment variables in the hosting dashboard, then deploy.

## Run locally
```bash
npm install
npm run dev
```

## Admin flow
- Admin signs in with the email used above.
- Admin review tab shows pending submissions.
- Approve publishes a diagram to the public library.
- Reject removes the submission and its uploaded file.

## Security notes
- Row Level Security is enabled for profiles and diagrams.
- Public visitors can only query approved diagrams.
- Signed-in users can create pending submissions only under their own user ID.
- Only the admin profile can approve/update or delete submissions.
- The storage bucket is public so approved file URLs can be opened directly; do not upload private or sensitive files.
