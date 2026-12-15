<div align="center">

# 🌸 SakhiMart

### One storefront for women-led small businesses.

Buy from many sellers in one order, see real-time stock, and track every parcel.

![MongoDB](https://img.shields.io/badge/MongoDB-Atlas-47A248?logo=mongodb&logoColor=white)
![Express](https://img.shields.io/badge/Express-4-000000?logo=express&logoColor=white)
![React](https://img.shields.io/badge/React-Vite-61DAFB?logo=react&logoColor=black)
![Node](https://img.shields.io/badge/Node.js-ESM-339933?logo=nodedotjs&logoColor=white)
![Socket.IO](https://img.shields.io/badge/Socket.IO-4-010101?logo=socketdotio&logoColor=white)
![Status](https://img.shields.io/badge/Backend-complete-brightgreen)
![Status](https://img.shields.io/badge/Frontend-in%20progress-orange)

</div>

---

## 📖 Table of contents

- [Vision](#-vision)
- [The problem](#-the-problem)
- [How SakhiMart works](#-how-sakhimart-works)
- [Features](#-features)
- [Tech stack](#-tech-stack)
- [Project status](#-project-status)
- [Design](#-design)
- [Getting started](#-getting-started)
- [Testing the flows](#-testing-the-flows)
- [API overview](#-api-overview)
- [Folder structure](#-folder-structure)
- [Important notes](#-important-notes)
- [Roadmap](#-roadmap)
- [Author](#-author)

---

## 🌟 Vision

Across India, women run small businesses from their homes: pickles, handloom textiles, jute baskets, jewellery, candles, skincare. Most of them sell through WhatsApp groups and Instagram DMs, with no shared storefront, no live stock, and no order tracking.

**SakhiMart (सखी = "a woman's close friend") gives them one marketplace to sell from.** Each seller gets her own shop, her own dashboard and her own orders. Customers get a single cart, a single checkout, and clear tracking for every parcel.

> Our goal is a trusted, simple and dependable marketplace where a home business can look as professional as a big brand.

## 🧩 The problem

| Today | With SakhiMart |
| --- | --- |
| Orders arrive through chats and are easy to lose | Every order is recorded, split per seller and tracked |
| Sellers sell items they've already run out of | Stock is decremented atomically at checkout and can never go negative |
| Customers ask "where is my parcel?" | A live tracker per seller: Placed, Confirmed, Packed, Shipped, Delivered |
| Buyers must order from each seller separately | One cart and one checkout across many sellers |
| Trust is hard to build online | Seller verification, admin approval and reviews from real buyers |

## 🔄 How SakhiMart works

```text
Seller registers → Aadhaar check (sandbox) → creates shop → Admin approves → adds products & stock
                                                                    │
Customer browses → adds items from many sellers → ONE checkout ─────┘
                                                        │
                       Order is split into one sub-order per seller
                                                        │
        Each seller confirms → packs → ships → delivers (customer sees every step live)
```

## ✨ Features

### 👩 Customer
- Browse the storefront with search, category filters and sorting
- Live stock badges: *In stock, Only 2 left, Out of stock*
- One cart with items grouped by seller ("Sold by …")
- Single checkout with delivery address
- Per-seller order tracking with live updates
- Reviews for delivered products

### 🛍️ Seller
- Sign-up with Aadhaar verification (sandbox) and a manual-review fallback
- Create and edit her own shop profile
- Product management with image upload, price, MRP, stock and low-stock limit
- Order inbox with one-click actions: Confirm, Mark packed, Mark shipped, Mark delivered
- Dashboard with new orders, low-stock alerts and a 7-day sales chart

### 🛡️ Admin
- Seller shop approvals (approve, reject, suspend)
- Aadhaar manual-review queue
- Marketplace overview, all orders, reports and moderation
- Admin accounts are created only through a seed script, never through sign-up

### ⚙️ Platform
- Three separate sign-in tabs (customer, seller, admin); the server checks that the role matches the account
- JWT authentication with role-protected routes
- Per-seller sub-orders inside a single order
- Atomic stock updates to prevent overselling
- Real-time updates over Socket.IO
- zod validation and a central error handler

## 🛠️ Tech stack

| Layer | Technology |
| --- | --- |
| Database | MongoDB Atlas, Mongoose |
| Backend | Node.js (ES modules), Express |
| Auth | JWT, bcryptjs |
| Validation | zod |
| Uploads | multer (local disk now, Cloudinary for deployment) |
| Real-time | Socket.IO |
| Frontend | React, Vite, React Router, Axios |
| Styling | Plain CSS |

## 🚦 Project status

| Phase | Scope | Status |
| --- | --- | --- |
| 1 | Project setup, database models, server and client skeleton | ✅ Done |
| 2 | Register, three logins, JWT, role-protected routes | ✅ Done |
| 3 | Aadhaar check (sandbox), shop profile, products with image upload, admin approval | ✅ Done |
| 4 | Storefront (backend API) | ✅ Done |
| 5 | Cart, checkout, order splitting, atomic stock update | ✅ Done |
| 6 | Live stock and order tracking with Socket.IO | ✅ Done |
| 7 | Dashboards, charts, reviews (backend) | ✅ Done |
| 8 | Payment (test mode), notifications, deployment | 🚧 Planned |
| UI | React frontend built from the designs | 🚧 In progress |

## 🎨 Design

The UI was designed first. A static reference lives at [`docs/ui-reference.html`](docs/ui-reference.html).

**Screens**
1. **Shopping path:** Storefront, Cart and checkout, Order tracking
2. **Sign-in and dashboards:** three-role sign-in, Customer dashboard, Seller dashboard, Admin dashboard

**Look and feel:** deep maroon primary, mustard-gold accents, warm off-white background, rounded cards and small status pills.

<!-- Add your Figma screenshots here:
![Shopping path](docs/screenshots/shopping-path.png)
![Dashboards](docs/screenshots/dashboards.png)
-->

## 🚀 Getting started

### Prerequisites
- Node.js 18 or later
- A free [MongoDB Atlas](https://www.mongodb.com/atlas) cluster (database user created, your IP allowed)

### 1. Clone

```bash
git clone https://github.com/Jeevan-33/sakhimart.git
cd sakhimart
```

### 2. Server

```bash
cd server
npm install
cp .env.example .env      # fill in MONGO_URI, JWT_SECRET, admin email and password
npm run seed              # creates the admin account (run once)
npm run dev               # http://localhost:5000
```

Check `http://localhost:5000/api/health`. You should see `{"ok":true,"name":"SakhiMart API"}`.

### 3. Client

```bash
cd client
npm install
cp .env.example .env
npm run dev               # http://localhost:5173
```

## 🧪 Testing the flows

### Auth and roles (Postman or the website)
1. `POST /api/auth/register` with `{ "name": "Priya", "email": "priya@test.com", "password": "secret1", "role": "customer" }` returns a token.
2. Register a seller the same way with `"role": "seller"`.
3. `POST /api/auth/login` with `{ email, password, role }`. A wrong role returns `403`.
4. Call `/api/customer/ping`, `/api/seller/ping` and `/api/admin/ping` with `Authorization: Bearer <token>`. Only the matching role gets `200`.

### Seller onboarding (Aadhaar sandbox)

| Input | Result |
| --- | --- |
| OTP | Always `123456` |
| Aadhaar `234567890124` (ends in an even digit) | ✅ Verified |
| Aadhaar `234567890125` (ends in an odd digit) | ❌ Not eligible, can request admin review |

1. Register a seller and sign in on the **Seller** tab.
2. Enter `234567890124`, tick consent, send the OTP, enter `123456`.
3. Create the shop. Status: *waiting for approval*.
4. Sign in on the **Admin** tab and approve the shop.
5. Back as the seller, add a product with a photo and stock.
6. Open `http://localhost:5000/api/products` and the product is listed publicly.
7. For the second path, use `234567890125`, request a review, then mark the seller verified as admin.

## 🔌 API overview

All routes are prefixed with `/api`. 🔒 means a JWT is required.

```text
AUTH
POST   /auth/register
POST   /auth/login
GET    /auth/me                              🔒

SHOPS
GET    /shops/public
POST   /shops/aadhaar/start                  🔒 seller
POST   /shops/aadhaar/verify                 🔒 seller
POST   /shops/aadhaar/review-request         🔒 seller
GET    /shops/mine                           🔒 seller
POST   /shops                                🔒 seller
PATCH  /shops/mine                           🔒 seller

PRODUCTS
GET    /products?search=&category=&shop=&sort=
GET    /products/:id
GET    /products/mine                        🔒 seller
POST   /products                             🔒 seller (approved shop only)
PATCH  /products/:id                         🔒 seller
DELETE /products/:id                         🔒 seller

UPLOADS
POST   /uploads                              🔒 seller (multipart field "image", max 2 MB)

ADMIN
GET    /admin/summary                        🔒 admin
GET    /admin/shops?status=                  🔒 admin
PATCH  /admin/shops/:id/status               🔒 admin
GET    /admin/aadhaar-reviews                🔒 admin
PATCH  /admin/users/:id/aadhaar              🔒 admin
```

Cart, orders, reviews and dashboard routes are documented in `server/src/routes/`.

### Real-time events (Socket.IO)
Sockets join the room `user:<id>`. Stock changes and order status changes are pushed to the right customers and sellers, so the storefront and tracking pages update without a refresh.

## 📁 Folder structure

```text
sakhimart/
├── client/                    React + Vite frontend
│   └── src/
│       ├── api/               axios instance and helpers
│       ├── components/        shared and seller components
│       ├── context/           AuthContext
│       ├── pages/             Home, Login, Register, dashboards
│       └── styles.css
├── server/
│   ├── server.js              Express + Socket.IO entry point
│   └── src/
│       ├── config/            database, upload paths
│       ├── controllers/       business logic
│       ├── middleware/        protect (JWT), allowRoles(...)
│       ├── models/            User, Shop, Product, Order, ...
│       ├── routes/            route definitions
│       ├── services/          Aadhaar sandbox service
│       ├── utils/             httpError
│       └── socket.js          Socket.IO rooms
└── docs/
    └── ui-reference.html      design preview
```

## ⚠️ Important notes

- **Aadhaar is a sandbox only.** The check in `server/src/services/aadhaar.js` is a mock for development. Real Aadhaar authentication needs a UIDAI-approved provider, and private apps may not store Aadhaar numbers. Before any real launch, replace it with another onboarding check (for example shop documents plus admin review).
- **The Aadhaar number is never stored.** Only the result (`verified`, `not_eligible`, `review_requested`) is saved.
- Never commit `.env`. Admin accounts exist only through `npm run seed`.
- Passwords are hashed with bcryptjs, which needs no native build on Windows.
- Uploaded images go to `server/uploads/` (Git-ignored). Switch to Cloudinary before deploying.
- Prices are snapshotted into each order at checkout, and stock never goes below zero.

## 🗺️ Roadmap

- [ ] Finish the React frontend: storefront, cart and checkout, order tracking, three dashboards
- [ ] Payment integration in test mode (Razorpay)
- [ ] In-app and email notifications
- [ ] Production onboarding check to replace the Aadhaar sandbox
- [ ] Cloudinary image storage
- [ ] Rate limiting, Helmet and automated tests
- [ ] Deploy: API on Render, database on Atlas, client on Vercel
- [ ] Regional language support and seller analytics

## 👩‍💻 Author

**Jeevan AE**, AIML engineering student and full-stack developer.

[GitHub](https://github.com/Jeevan-33) · [LinkedIn](https://www.linkedin.com/in/jeevan-ae) · [YouTube: The Tech Odyssey](https://www.youtube.com/@thetechodysseyyt)

---

<div align="center">

If you like this project, give it a ⭐

*Built to help women-led small businesses sell with confidence.*

</div>
