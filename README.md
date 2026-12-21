# E-commerce UI

The repository contains three apps: the customer storefront (`client`), admin dashboard (`admin`), and shared API (`backend`).

## Run all apps locally

1. Make sure MySQL Server is running and the schema has been migrated. Follow [backend setup](./backend/README.md).
2. Keep the database URL and bootstrap admin credentials in `backend/.env`. Never commit that file.
3. Install dependencies once after cloning:

   ```powershell
   pnpm install
   pnpm --dir backend install --frozen-lockfile
   pnpm --dir client install --frozen-lockfile
   pnpm --dir admin install --frozen-lockfile
   ```

4. Stop any separately started Next.js/API processes, open a terminal at the repository root, and run:

   ```powershell
   pnpm dev
   ```

Open only `http://localhost:3000`: customers see the storefront, while an authenticated admin is redirected to `/admin` on that same origin. The API (4000) and admin Next.js server (3001) are internal development services reached through the storefront's proxy. Press Ctrl+C in the root terminal to stop all three.
