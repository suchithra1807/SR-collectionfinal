# Turn off email verification for SR Collections

The website already signs customers in immediately when Supabase returns a session after sign-up. Whether email confirmation is required is controlled by your Supabase project setting, not by frontend code.

1. Open https://supabase.com/dashboard/project/voaezatdsiprpmlkdrvj/auth/providers
2. Open the Email provider settings (Authentication → Sign In / Providers → Email).
3. Turn OFF **Confirm email** (the label may appear as **Email confirmations** depending on the dashboard version).
4. Save the change.
5. In your local project, restart Vite: stop it with Ctrl+C, then run `npm run dev`.
6. Register a new test account. It should sign in immediately without an OTP or confirmation email.

Existing accounts that were created while confirmation was enabled may remain unconfirmed. You may need to confirm those accounts in Supabase Authentication → Users, or register a fresh test account after changing the setting.

Do not put a Supabase secret/service-role key in `.env.local` or frontend code. Keep only the project URL and publishable key there.
