# Workspace

## Overview

Full-stack e-commerce web application with a professional admin dashboard. Built as a pnpm workspace monorepo using TypeScript.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **Frontend**: React + Vite + Tailwind CSS (artifacts/ecommerce)
- **API framework**: Express 5 (artifacts/api-server)
- **Database**: PostgreSQL + Drizzle ORM
- **Auth**: JWT (jsonwebtoken) + bcryptjs
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (CJS bundle)

## Key Commands

- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- `pnpm --filter @workspace/api-server run dev` — run API server locally

## Application Structure

### Public Storefront (/)
- Product listing with images, names, prices
- Product detail page (/products/:id)
- Checkout form (/checkout/:productId) — customer name, phone (8-digit), address, quantity
- Order confirmation with WhatsApp link (/order-confirmation/:orderId)

### Admin Dashboard (/dashboard)
- Login with JWT auth (username: admin, password: admin123)
- Dashboard overview with stats (total orders, pending, delivered, revenue)
- Orders management — searchable/filterable table, status updates (/dashboard/orders)
- Product management — add/edit/delete (/dashboard/products)
- Invoice generation with print/PDF (/dashboard/orders/:id/invoice)

## Database Tables
- `products` — id, name, description, price, image_url, stock, created_at, updated_at
- `orders` — id, customer_name, phone, address, status, total_amount, created_at, updated_at
- `order_items` — id, order_id, product_id, product_name, quantity, unit_price
- `admin_users` — id, username, password_hash, created_at

## API Routes

### Auth
- POST /api/auth/login
- GET /api/auth/verify

### Products
- GET /api/products (public)
- POST /api/products (admin)
- GET /api/products/:id (public)
- PUT /api/products/:id (admin)
- DELETE /api/products/:id (admin)

### Orders
- POST /api/orders (public)
- GET /api/orders (admin, supports ?status=&search=)
- GET /api/orders/:id (public — used by order confirmation page)
- PUT /api/orders/:id/status (admin)

### Dashboard
- GET /api/dashboard/stats (admin)
- GET /api/dashboard/recent-orders (admin)
