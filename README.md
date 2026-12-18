# ProMech Solutions – E-Commerce Platform

A full-stack e-commerce application for CCTV and security cameras, headphones, keyboards and phone, computer and laptop accessories, built with **React + Vite + Tailwind CSS** on the frontend and **Node.js + Express + MongoDB** on the backend. It supports two roles — **Customer** and **Admin** — with JWT authentication, server-side price/stock validation, Cash on Delivery and **Khalti** payments, Cloudinary image uploads and real-time order notifications over Socket.IO.

## Features

**Customers**
- Register, login, logout, forgot/reset password, edit profile, change password
- Product catalogue with search, category and price filters, sorting and pagination
- Product details with image gallery, specifications, quantity selector, Buy Now and related products
- Shopping cart (guest cart in the browser, merged into the account cart on login) with live stock validation
- Checkout with COD or Khalti; Khalti payments are verified server-side via the Khalti lookup API
- Order success page, order history, status tracking timeline, order cancellation
- Real-time toast notifications when an order's status changes

**Admins**
- Separate admin login (`/admin/login`) — there is no public admin registration
- Dashboard: revenue, orders, customers, products, pending orders, low stock, sales and monthly revenue charts, recent orders/customers, top sellers
- Product CRUD with image upload (Cloudinary or local), specifications, SKU, discount, status and featured flags; typed confirmation before deletion
- Category CRUD (deletion is blocked while products still use the category)
- Order management: filter, search by order ID/customer, view details, update status, cancel (stock is restored automatically)
- Customer management: search, view details and order history, block/unblock
- Inventory: stock summary and value, low/out-of-stock views, inline stock updates
- Real-time notifications when new orders arrive

## Tech stack

| Layer | Technologies |
| --- | --- |
| Frontend | React 19, Vite, Tailwind CSS v4, React Router, Axios, Lucide React, React Hot Toast, Recharts, Socket.IO client |
| Backend | Node.js, Express, MongoDB, Mongoose, JWT, bcrypt.js, express-validator, Helmet, express-rate-limit, express-mongo-sanitize, Multer, Cloudinary, Nodemailer, Socket.IO |

## Getting started

Requirements: Node.js 18 or newer. MongoDB is optional in development.

```bash
# 1. Backend
cd backend
cp .env.example .env        # then edit values
npm install
npm run dev                 # http://localhost:5000

# 2. Frontend (new terminal)
cd frontend
npm install
npm run dev                 # http://localhost:5173
```

The Vite dev server proxies `/api`, `/uploads` and `/socket.io` to the backend, so cookies work without extra CORS setup.

### Database

The store starts **empty**. Every product, order, customer and revenue figure shown on the storefront and the admin dashboard comes from the database, and open pages refresh live over Socket.IO whenever that data changes.

- **Without a MongoDB install:** leave `MONGO_URI` empty. The server runs a bundled local MongoDB and keeps its data on disk in `backend/.data/db`, so everything survives restarts. On first start it creates the admin account and six empty starter categories.
- **With your own MongoDB (recommended for production):** set `MONGO_URI` in `backend/.env`, then run `npm run seed` once to create the admin account and the starter categories.

| Command (in `backend`) | Effect |
| --- | --- |
| `npm run seed` | Creates the admin account and starter categories if they are missing. Existing data is kept. |
| `npm run seed:demo` | Also adds sample products, customers and orders, for demonstrations only. |
| `npm run seed -- --reset` | **Deletes all data**, then recreates the admin account and starter categories. |

Stop the server before running a seed command against the bundled local database, because only one process can open `backend/.data/db` at a time.

### Admin account

| Role | Email | Password |
| --- | --- | --- |
| Admin | `prabesh@promech.com` | `admin123` |

The admin signs in at `/admin/login`. There is no public admin registration, and customers create their own accounts at `/register`. Change the admin password before deploying anywhere public.

### Optional integrations

| Integration | Variables | Behaviour when not configured |
| --- | --- | --- |
| Khalti | `KHALTI_SECRET_KEY`, `KHALTI_BASE_URL` | Khalti option is disabled at checkout |
| Cloudinary | `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | Images are saved to `backend/uploads` |
| SMTP email | `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM` | Emails (order confirmations, reset links) are printed to the server console |

For Khalti sandbox testing, use a test secret key from the [Khalti developer portal](https://dev.khalti.com/) with `KHALTI_BASE_URL=https://dev.khalti.com/api/v2`.

## Payment flow (Khalti)

1. The customer places an order with `paymentMethod: KHALTI`. The server prices the items from the database, reserves stock and calls Khalti's `epayment/initiate` API.
2. The browser is redirected to Khalti. After payment, Khalti redirects back to `/payment/khalti/callback?pidx=...`.
3. The frontend sends the `pidx` to `POST /api/payments/khalti/verify`. The server calls Khalti's `epayment/lookup` API and only marks the order **Paid** when the status is `Completed` **and** the amount matches the order total.
4. Failed, expired or cancelled payments cancel the order and return the stock. Unpaid Khalti orders older than one hour are expired automatically.

## API overview

| Method | Endpoint | Access |
| --- | --- | --- |
| POST | `/api/auth/register`, `/api/auth/login`, `/api/auth/logout` | Public |
| GET | `/api/auth/me` | Authenticated |
| PUT | `/api/auth/profile`, `/api/auth/password` | Authenticated |
| POST | `/api/auth/forgot-password`, `/api/auth/reset-password/:token` | Public |
| GET | `/api/products`, `/api/products/:id`, `/api/products/price-range` | Public |
| GET | `/api/products/admin/all` | Admin |
| POST / PUT / DELETE | `/api/products`, `/api/products/:id` | Admin |
| PATCH | `/api/products/:id/stock` | Admin |
| GET | `/api/categories` | Public |
| POST / PUT / DELETE | `/api/categories`, `/api/categories/:id` | Admin |
| POST | `/api/orders` | Customer |
| GET | `/api/orders/my-orders` | Authenticated |
| GET | `/api/orders/:id` | Owner or Admin |
| PUT | `/api/orders/:id/cancel` | Owner |
| GET | `/api/orders` | Admin |
| PUT | `/api/orders/:id/status` | Admin |
| GET | `/api/users`, `/api/users/:id` | Admin |
| PUT | `/api/users/:id/block` | Admin |
| GET / POST / PUT / DELETE | `/api/cart`, `/api/cart/:productId`, `POST /api/cart/merge` | Authenticated |
| GET | `/api/payments/config` | Public |
| POST | `/api/payments/khalti/initiate`, `/api/payments/khalti/verify` | Authenticated |
| GET | `/api/admin/stats`, `/api/admin/inventory` | Admin |
| POST | `/api/upload` | Admin |
| POST | `/api/newsletter` | Public |

## Security measures

- Passwords hashed with bcrypt (12 rounds); password changes invalidate existing tokens
- JWT in an `httpOnly` cookie (Bearer header also accepted); role-based route guards on server and client
- Role is never accepted from client input; admins cannot be created through the API
- Input validation with express-validator on every write endpoint
- Helmet security headers, CORS restricted to `CLIENT_URL`, rate limiting (stricter on auth and password reset)
- NoSQL injection protection via express-mongo-sanitize, explicit ObjectId validation and escaped search regexes
- Prices, totals and stock are always computed on the server; stock is reserved atomically to prevent overselling
- Password reset tokens are hashed, single-use and expire after 30 minutes; responses don't reveal whether an email exists
- Khalti payments are verified server-to-server before an order is marked paid

## Project structure

```
promech-solution/
├── backend/
│   ├── config/        # env, database, Cloudinary
│   ├── controllers/   # route handlers
│   ├── middleware/    # auth, validation, errors, uploads, rate limits
│   ├── models/        # Mongoose schemas
│   ├── routes/        # Express routers
│   ├── services/      # orders/inventory, Khalti, email, images, sockets, cleanup
│   ├── utils/         # helpers, pricing, tokens, seed script
│   ├── uploads/       # local image storage (fallback)
│   └── server.js
└── frontend/
    └── src/
        ├── admin/       # admin dashboard pages
        ├── customer/    # customer dashboard pages
        ├── components/  # shared UI
        ├── context/     # auth, cart, socket providers
        ├── hooks/
        ├── layouts/     # main, account and admin layouts
        ├── pages/       # storefront and auth pages
        ├── routes/      # route guards
        ├── services/    # API client
        └── utils/
```

## Production build

```bash
cd frontend && npm run build
cd ../backend && NODE_ENV=production npm start
```

With `NODE_ENV=production` the backend also serves `frontend/dist`. Set `JWT_SECRET`, `MONGO_URI` and `CLIENT_URL` (your public URL) before starting.
