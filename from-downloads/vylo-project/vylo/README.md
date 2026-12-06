# Welcome to your Lovable project

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Open your project in the [Lovable editor](https://lovable.dev) and keep building.

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: connect the project to GitHub and every change made in Lovable is committed straight to your repository.
- **Full ownership**: this code is yours. Push to your repository and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```

## Supabase and Netlify deployment

1. In Netlify, use the build command `npm run build` and publish directory `dist`
   (also declared in `netlify.toml`). The Vite config selects Nitro's Netlify
   preset; its server function is emitted under `.netlify/functions-internal`.
2. Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` to the Netlify environment
   for each deploy context, then trigger a fresh deploy. These `VITE_` values are
   included in browser code: the anon/publishable key is public by design. Never
   add a Supabase `service_role` key to a `VITE_` variable or the browser app.
3. Back up the Supabase project, review `Global.SQL`, and run it in the SQL Editor.
   Do not run the retired `vylo-hardening.sql`. The setup script does not create
   a Founder or reset existing passwords. To bootstrap a new project, create the
   Founder user in Supabase Authentication, then run this once with that exact
   email:

   ```sql
   insert into public.vlyo_admins (user_id, email, display_name, full_name, role, status)
   select id, lower(email), coalesce(raw_user_meta_data ->> 'full_name', email),
          coalesce(raw_user_meta_data ->> 'full_name', email), 'founder', 'active'
   from auth.users
   where lower(email) = lower('FOUNDER_EMAIL');
   ```

4. Disable public sign-ups in Supabase Auth. Rotate any password that was ever
   shared or used as a bootstrap password. Use unique, strong passwords and MFA
   where available.
5. Founder/Admin can create staff accounts in `/admin/admins`; the current
   enforced roles are Founder, Admin, Staff, Support, and Viewer. Their module
   access is fixed in the app and SQL policies. The role-permissions screen's
   custom matrix is not yet used to authorize accounts, so do not rely on custom
   roles or per-action permissions for security. Account creation sets an initial
   password directly and does not send an invitation email.
6. The Homepage editor uploads public MP4 wallpapers to the `vylo-wallpapers`
   Supabase Storage bucket (50 MB maximum), then requires a separate save or
   publish action. Use only content intended to be public.

Do not treat a successful SQL execution as proof that RLS is correct. Verify
anonymous reads and each staff role's allowed/denied reads and writes in a
staging Supabase project before production deployment.

### Deploying a packaged build

The app uses SSR, so a ZIP containing only `dist` is not a complete deployment.
The deployment bundle must include both `dist` and the generated Netlify
function under `.netlify/functions-internal/server`. Extract the provided
deployment ZIP, open a terminal in the extracted folder, log into and link the
intended Netlify site with Netlify CLI, then run `netlify deploy` for a draft
preview. After verifying it, run `netlify deploy --prod`. Do not upload the ZIP
to Netlify Drop as a static-only site.

## Built with

- TanStack Start
- TypeScript
- React
- Tailwind CSS
