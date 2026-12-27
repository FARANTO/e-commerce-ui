# E-commerce UI

The repository contains three apps: the customer storefront (`client`), admin dashboard (`admin`), and shared API (`backend`).

## Run all apps locally

1. Make sure MySQL Server is running and the schema has been migrated. Follow [backend setup](./backend/README.md).
2. Keep the database URL and bootstrap admin credentials in `backend/.env`. Never commit that file.
3. Install dependencies once after cloning:

   ```powershell
   npm install -g pnpm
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

Create the database
Open the MySQL Command Line Client and sign in as an administrator, typically root. At the MySQL prompt, run the following, replacing the password placeholder with a private password:
CREATE DATABASE IF NOT EXISTS ecommerce_db
  CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE USER 'ecommerce_app'@'127.0.0.1'
  IDENTIFIED BY 'YOUR_PRIVATE_PASSWORD';

GRANT ALL PRIVILEGES ON ecommerce_db.* TO 'ecommerce_app'@'127.0.0.1';
FLUSH PRIVILEGES;
EXIT;

Set up and run the project
Extract the ZIP, open the project’s root folder in VS Code, and run these commands in its PowerShell terminal:

Open backend\.env in VS Code. Set DATABASE_URL to use the same database password you created above, and replace the example admin email and password with your own:

If your database password contains URL-reserved characters such as @, :, /, or #, URL-encode them in DATABASE_URL.

Back in the root terminal, create the Prisma client, apply the schema, and seed the initial data:

pnpm --dir backend db:generate
pnpm --dir backend db:deploy
pnpm --dir backend db:seed
pnpm dev

Open http://localhost:3000 in your browser. Keep the MySQL Server and terminal running while you use the app; press Ctrl+C in the terminal to stop the app.
