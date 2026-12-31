# The Journal

A frontend-only editorial blogging website built with React, TypeScript, Vite, Tailwind CSS, React Router, Tiptap and browser LocalStorage.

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
- `/admin` — no-login content workspace to create, edit, publish, unpublish and delete stories.

On Vercel, the included rewrite configuration routes direct requests such as `/admin` and `/about` to the React application.

## Storage and limitations

All posts are stored in `localStorage` under `the-journal-posts-v1`. The initial state includes one featured sample story, seeded once per browser. Changes persist in the same browser profile and device only. There is no server, shared database, authentication, or multi-device synchronization. The admin page is intentionally open as requested, so do not use it for sensitive content or deploy it as a secure CMS.
The `/admin` dashboard controls published stories, public page text, and contact form submissions. Contact submissions are stored in `localStorage` under `the-journal-messages-v1`; page text is stored under `the-journal-settings-v1`. These values remain local to the browser and are not sent to a server.

Cover image uploads are converted to data URLs and limited to 1.5 MB each to reduce browser storage pressure. Remote image URLs can also be used. The rich-text editor supports headings, bold, italic, underline, strike-through, lists, blockquotes, and links.

The contact form provides an on-page confirmation but does not send or store messages because this application has no backend.
