# Setup Guide

## 1. Install dependencies

```bash
npm install
```

## 2. Create environment file

Copy `.env.example` to `.env` and fill in:

```env
SUPABASE_URL=https://your-project-ref.supabase.co
SUPABASE_ANON_KEY=your-public-anon-key
```

## 3. Run the build

```bash
npm run build
```

This does four things:

1. creates `assets/js/env.js` from `.env`
2. copies the Supabase browser bundle into `assets/vendor/`
3. compiles Tailwind CSS
4. prepares a deployable `dist/` folder

## 4. Local development

Use two terminals if needed:

```bash
npm run dev
```

and a static server of your choice that serves the project root.

Examples:

```bash
npx serve .
```

or use the VS Code Live Server extension.

## 5. Supabase setup

1. Create a new Supabase project.
2. Open the SQL editor.
3. Run `supabase/schema.sql`.
4. Run `supabase/rls.sql`.
5. In Authentication, create internal users for admins and chapter heads.
6. In Storage, confirm the `program-images` bucket exists.

If you already ran the earlier Phase 1 SQL, re-run both files so `get_public_stats()` and its execute grant are added.

## 6. Deploy

### Vercel

1. Import the repository.
2. Set build command to `npm run build`.
3. Set output directory to `dist`.
4. Add `SUPABASE_URL` and `SUPABASE_ANON_KEY` in project environment variables.

### Netlify

1. Connect the repository.
2. Set build command to `npm run build`.
3. Set publish directory to `dist`.
4. Add `SUPABASE_URL` and `SUPABASE_ANON_KEY` in site environment variables.

## Notes

- The anon key is safe to expose in the browser. Access control must still be enforced through Supabase RLS.
- Dashboard access depends on records in the `public.users` table matching authenticated users from `auth.users`.
- New auth users are created with safe default profile values. Admin role and chapter assignment must be set later through SQL or admin tooling.
- After login as an admin, role and chapter assignment can be managed from the Admin Dashboard user-management panel.

## Demo Prep Checklist

1. Run `supabase/schema.sql` and `supabase/rls.sql`.
2. Optionally run `supabase/seed.sql` for sample chapters, programs, and chapter updates.
3. Create at least one admin account in Supabase Auth.
4. Create at least one chapter-head account in Supabase Auth.
5. Sign in as admin and confirm both accounts appear in the User Management panel.
6. Assign the chapter-head account to a sample chapter from the Admin Dashboard.
7. Create or confirm sample programs and chapters.
8. Create or confirm sample chapter updates.
9. Submit one volunteer form and one membership form from the public site.
10. Verify the admin dashboard shows content, users, chapter updates, and submissions.

## Recommended Demo Flow

1. Start on the homepage and show the live stats plus featured content.
2. Open the Programs and Chapters pages to show public-facing content from Supabase.
3. Submit the Volunteer and Membership forms to show public data capture.
4. Log in as admin and show Programs, Chapters, User Management, and Chapter Updates.
5. Edit a program or chapter to show CRUD working live.
6. Assign a chapter to the chapter-head account from User Management.
7. Log out and sign in as the chapter-head account.
8. Show the assigned chapter details and save a small chapter information update.
