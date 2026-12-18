# SR Collections – final connection and launch steps

## Authentication choice: no email OTP for now

The project is configured to use Supabase email/password authentication. To let customers create an account and sign in immediately without waiting for an email OTP:

1. Open the Supabase project: https://supabase.com/dashboard/project/voaezatdsiprpmlkdrvj
2. Go to Authentication → Sign In / Providers (or Authentication → Providers) → Email.
3. Turn **Confirm email** OFF and save.
4. Test a new customer account. With confirmation disabled, Supabase should return a session immediately.

This is the simplest way to launch without setting up Resend/custom SMTP. It means email addresses are not verified. Do not enable OTP/email confirmation again until custom SMTP and an OTP email template are configured.

## Supabase database

The app uses these existing migrations in filename order:

1. `supabase/migrations/20261202052835_create_sr_collection_schema.sql`
2. `supabase/migrations/20261202060000_seed_catalogue_and_studio_columns.sql`
3. `supabase/migrations/20261202070000_set_all_product_prices_1299.sql`

Run them in Supabase → SQL Editor, in that order, if they have not already been applied. The third migration sets all existing product prices to ₹1,299. The local preview catalogue also uses ₹1,299 for every product.

## Environment variables

The local `.env.local` file is configured with the project URL and the publishable key supplied for this project. Do not commit `.env.local` to GitHub. `.gitignore` excludes local environment files.

For Vercel, open Project → Settings → Environment Variables and add:

- `VITE_SUPABASE_URL` = `https://voaezatdsiprpmlkdrvj.supabase.co`
- `VITE_SUPABASE_PUBLISHABLE_KEY` = the Supabase publishable key for this project

Apply to Production, Preview and Development, save, then redeploy. A Vite app needs these variables at build time.

## Deploy to Vercel

1. Commit and push the updated project to the GitHub repository.
2. In Vercel, import `suchithra1807/sr-collection` (or open the existing Vercel project).
3. Framework preset: Vite; Build command: `npm run build`; Output directory: `dist`.
4. Add the two environment variables above.
5. Deploy / Redeploy.
6. In Supabase → Authentication → URL Configuration, set Site URL to the deployed Vercel URL and add that URL to Redirect URLs. If you later use a custom domain, add it too.

## Verification checklist

- Register a new test account after disabling Confirm email.
- Confirm the user appears in Supabase → Authentication → Users.
- Sign out and sign back in.
- Test product browsing, cart, wishlist and checkout after the database migrations have been applied.

The repository ZIP is prepared, but a production deployment cannot be performed from this local editing session. Vercel deployment and Supabase dashboard settings require signing in to those services.
