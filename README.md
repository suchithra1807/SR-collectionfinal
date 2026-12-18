# SR Collection

Boutique storefront (React + Vite + Tailwind + Supabase) with a customization studio.

## Run locally

1. Install dependencies: `npm install`.
2. Copy `.env.example` to `.env.local`.
3. In `.env.local`, set `VITE_SUPABASE_URL` and either `VITE_SUPABASE_PUBLISHABLE_KEY` (recommended) or `VITE_SUPABASE_ANON_KEY` from your Supabase project's API settings.
4. In Supabase SQL Editor, run the files in `supabase/migrations/` in filename order.
5. In Supabase Authentication -> URL Configuration, set the Site URL to your deployed website URL and add your local URL (for example `http://localhost:5173/**`) and deployed URL to the Redirect URLs list.
6. Run `npm run dev`.

Without Supabase environment variables the storefront stays in preview mode. The sign-in page is available, but real registration, login, cart, wishlist and orders require a connected Supabase project. Do not put a Supabase `service_role` or secret key in any `VITE_` variable or browser code.

## Studio libraries

Built-in vector materials/designs live in `src/config/materialConfig.ts` and `designConfig.ts`.
To use real photos: put files in `public/assets/...` and set `imagePath`/`thumbnail`/`overlay2d` (see comments in those files and `mannequinConfig.ts` for your own mannequin photo / 3D GLB).
