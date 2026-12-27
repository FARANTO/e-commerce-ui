# E-commerce API

This TypeScript/Express API is shared by the customer storefront and admin dashboard. MySQL stores users, products, categories, orders, payments, stock, and hashed session tokens.

## Requirements

- Node.js and pnpm
- MySQL Server 8.x running locally (the MySQL command-line client alone is not a server)

## Prepare MySQL

Connect to MySQL as an administrator and create the database and app account. Use a private password and do not commit it:

```sql
CREATE DATABASE IF NOT EXISTS ecommerce_db
  CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER 'ecommerce_app'@'127.0.0.1'
  IDENTIFIED BY 'YOUR_PRIVATE_PASSWORD';
GRANT ALL PRIVILEGES ON ecommerce_db.* TO 'ecommerce_app'@'127.0.0.1';
FLUSH PRIVILEGES;
```

## Configure and run locally

1. Copy `.env.example` to `.env`.
2. Set `DATABASE_URL` to `mysql://ecommerce_app:YOUR_PRIVATE_PASSWORD@127.0.0.1:3306/ecommerce_db`.
3. Set `ADMIN_EMAIL` and `ADMIN_PASSWORD` to the initial admin account you want. Do not use the example values.
4. Install and initialize:

   ```sh
   pnpm install
   pnpm db:generate
   pnpm db:deploy
   pnpm db:seed
   ```

5. From the repository root, start the storefront, admin dashboard, and API together with `pnpm dev`. Open `http://localhost:3000`; admin users are routed to `/admin` on that same origin.
6. If you open the site using a LAN address instead of `localhost`, add that exact origin (for example, `http://192.168.1.5:3000`) to `CLIENT_ORIGIN`. Separate multiple allowed origins with commas, then restart the development services. The API health check is available at `http://localhost:4000/api/health` and should return `{"status":"ok","storage":"mysql"}`.

The migration creates normalized tables for users/sessions, categories, products/variants/images, orders/order items, and payments. The seed command adds missing catalog records and creates the admin if needed. If that admin already exists, it resets the admin password to the current `ADMIN_PASSWORD`; it does not overwrite existing catalog records or change a customer account into an admin.

## Add another admin

Multiple admin accounts can coexist. To add one without changing the existing admins:

1. Back up your database before making account changes.
2. In `backend/.env`, set `ADMIN_EMAIL` to the new admin's unique email address.
3. Set `ADMIN_PASSWORD` to a strong password of at least 8 characters.
4. From the repository root, run:

   ```powershell
   pnpm --dir backend db:seed
   ```

5. Sign in with the new email and password. The existing admin accounts remain in the database.

The seed command hashes the password before saving it. If `ADMIN_EMAIL` already belongs to an admin, running the command resets that account's password instead of creating a duplicate. If the email belongs to a customer, the command stops with an error; it does not promote that customer. To add another admin later, change `ADMIN_EMAIL` and `ADMIN_PASSWORD` to that admin's new credentials and run the seed command again. Keep `backend/.env` private and never commit it.

For future schema changes, edit `prisma/schema.prisma`, then run `pnpm db:migrate --name describe_change` during development. Commit the generated migration. Use `pnpm db:deploy` to apply committed migrations in production.

## Data and security notes

- Public registration can only create customer accounts. Admin role assignment is server-controlled.
- Passwords use scrypt; browser session tokens are HttpOnly cookies and only their SHA-256 hashes are stored in MySQL.
- Checkout rechecks stock and creates order lines, updates inventory, and records the pending demo payment in one database transaction.
- Payment records are demo records. The API does not process payments or store card numbers/CVVs. Order status changes do not mark payments as successful.
- Product image strings are persisted in MySQL for local use. Before production, move uploaded images to object storage and store their URLs/keys instead.
- The cart remains browser-local. The API currently requires a customer session to check out.
- Protect `.env`; never commit database or admin credentials. Use the hosting provider's secret environment settings in deployment.
