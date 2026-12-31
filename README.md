# The Journal

An editorial blogging website built with React, TypeScript, Vite, Tailwind CSS, React Router, Tiptap, and optional Supabase shared storage.

## Run locally

1. Install Node.js 18+ (Node.js 20 LTS recommended).
2. Open a terminal in this folder.
3. Install dependencies:

   ```bash
   npm install
   ```

4. Start the development server:

   ```bash
   npm run dev
   ```

5. Open the local URL printed by Vite (usually http://localhost:5173).

## Pages

- `/` — public magazine-style homepage, category filters, search and featured story.
- `/about` — introduction and purpose of Akshara Literary.
- `/contact` — public contact form.
- `/story/:id` — full article page.
- `/admin` — editor dashboard. Supabase deployments require editor sign-in.

On Vercel, the included rewrite configuration routes direct requests such as `/admin` and `/about` to the React application.

## Storage and limitations

Supabase provides shared storage for stories, page settings, and contact messages. When Supabase is not configured, the app stays in local-only mode and saves content in this browser only.

### Enable shared storage on Vercel

1. Create a free Supabase project.
2. Run [`supabase/schema.sql`](./supabase/schema.sql) once in the Supabase SQL Editor.
3. Create the editor user in Supabase Authentication. Keep public sign-ups disabled.
4. Copy that user's Auth UID and run this in the SQL Editor, replacing the placeholder:

   ```sql
   insert into public.admin_users (user_id) values ('AUTH_USER_UUID');
   ```

5. Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` to the Vercel project's Environment Variables. Copy the project's Publishable key, never a Secret or service-role key. Redeploy after adding them.
6. Sign in at `/admin` using the editor user's email and password.

Set the same two variables in `.env.local` for local development. The first authorized sign-in on a browser with existing local content copies that browser's local stories and page settings to Supabase if the shared content row is empty. After that, Supabase is the shared source of truth; local content is not merged automatically. The app also accepts the older `VITE_SUPABASE_ANON_KEY` variable for existing deployments.

Supabase Row Level Security permits public reads and contact submissions, but only the `admin_users` account can change shared stories or page content and view/manage messages. Do not expose a Supabase service-role key in Vercel's `VITE_` variables.

Cover image uploads are converted to data URLs and limited to 1.5 MB each to reduce browser storage pressure. Remote image URLs can also be used. The rich-text editor supports headings, bold, italic, underline, strike-through, lists, blockquotes, and links.
