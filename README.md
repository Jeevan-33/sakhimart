# SakhiMart

A multi-seller shared storefront for women-led small businesses, with live inventory and order tracking.
Stack: MongoDB, Express, React (Vite), Node.js, Socket.IO.

## Status
- [x] Phase 1: project setup, database models, server and client skeleton
- [x] Phase 2: register, three separate logins (customer, seller, admin), JWT, role-protected routes
- [x] Phase 3: seller onboarding with Aadhaar check (sandbox), shop profile, products with image upload, admin approval
- [ ] Phase 4: storefront (see docs/ui-reference.html)
- [ ] Phase 5: cart, checkout, order splitting, atomic stock update
- [ ] Phase 6: Socket.IO live stock and order tracking
- [ ] Phase 7: dashboards, charts, reviews
- [ ] Phase 8: payment (test mode), notifications, deployment

## Run it

### 1. Database
Create a free cluster on MongoDB Atlas. Create a database user, allow your IP, and copy the connection string.

### 2. Server
```
cd server
npm install
cp .env.example .env      # then edit .env: MONGO_URI, JWT_SECRET, admin email and password
npm run seed              # creates the admin account (run once)
npm run dev               # http://localhost:5000
```
Check: open http://localhost:5000/api/health and you should see `{"ok":true,...}`.

### 3. Client
```
cd client
npm install
cp .env.example .env
npm run dev               # http://localhost:5173
```

## Test Phase 2 (Postman or the website)
1. `POST /api/auth/register` with `{ "name": "Priya", "email": "priya@test.com", "password": "secret1", "role": "customer" }` returns a token.
2. Register a seller the same way with `"role": "seller"`.
3. `POST /api/auth/login` with `{ email, password, role }`. A wrong role returns 403.
4. Call `GET /api/customer/ping`, `/api/seller/ping`, `/api/admin/ping` with `Authorization: Bearer <token>`. Only the matching role gets 200, the others get 403.
5. On the website, sign in on each tab. Each role lands on its own dashboard, and typing another role's URL sends you back to your own.

## Folder map
```
server/src/models       User, Shop, Product, Order (already includes seller-wise sub-orders)
server/src/middleware   protect (JWT) and allowRoles(...)
server/src/controllers  authController
server/src/routes       auth, demo (remove later)
server/src/socket.js    Socket.IO rooms: user:<id>
client/src/context      AuthContext
client/src/components   Header, ProtectedRoute
client/src/pages        Home, Login, Register, Dashboard
docs/ui-reference.html  the design preview to build the storefront from
```

## Notes
- Admin accounts cannot be created from sign-up. Use `npm run seed`.
- Passwords use bcryptjs (same idea as bcrypt, but needs no native build on Windows).
- Never commit `.env`. Aadhaar numbers must never be stored.

## Phase 3: how to test
Run `npm install` again in `server` (new package: multer), then restart both servers.

Sandbox Aadhaar rules (see `server/src/services/aadhaar.js`): OTP is always `123456`.
A number ending in an even digit returns female (verified); an odd digit returns male (not eligible).
Numbers must have 12 digits and cannot start with 0 or 1. Example: `234567890124` (verified), `234567890125` (not eligible).

1. Register a seller and sign in on the Seller tab. You see the Aadhaar steps.
2. Enter `234567890124`, tick consent, send OTP, enter `123456`. You reach "Create your shop".
3. Save the shop. Status: waiting for approval.
4. Sign in as admin (Admin tab). Approve the shop under "Seller shops".
5. Back on the seller dashboard, click "Check status". Add a product with a photo and stock.
6. Check the public API: http://localhost:5000/api/products shows the product.
7. Test the other path with a second seller: use `234567890125`, see "Not eligible", ask for review, then as admin click "Mark verified".

New API routes
```
POST /api/shops/aadhaar/start | verify | review-request     (seller)
GET  /api/shops/mine, POST /api/shops, PATCH /api/shops/mine  (seller)
GET  /api/shops/public
GET  /api/admin/summary | shops?status= | aadhaar-reviews     (admin)
PATCH /api/admin/shops/:id/status, PATCH /api/admin/users/:id/aadhaar
GET  /api/products?search=&category=&shop=&sort=              (public)
GET  /api/products/mine, POST/PATCH/DELETE /api/products      (seller, approved shop only)
POST /api/uploads  (multipart field "image")                  (seller)
```
Uploaded images are saved in `server/uploads/` (ignored by Git). Swap to Cloudinary when you deploy.
