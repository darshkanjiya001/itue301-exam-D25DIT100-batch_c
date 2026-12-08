# SwiftParcel – Implementation & Viva Guide

A beginner-friendly guide explaining how every part of SwiftParcel works so you can confidently explain it during viva.

---

## 1. Summary of the Five Examination Tasks

1. **Task 1 – React Architecture, Routing & State:** Built reusable components (`NavBar`, `ProtectedRoute`, `ParcelCard`) and pages (`LoginPage`, `BookParcelPage`, `MyParcelsPage`, `AgentPanel`) using React Router `Link` (no full page reloads), `AuthContext` (`useContext` + `useState`), controlled form inputs, and live charge calculation.
2. **Task 2 – API Consumption & Lazy Loading:** Connected frontend to backend using `fetch` (`src/api.js`), added loading/error states, in-memory status filtering, in-place cancel state updates, 401 auto-logout, and lazy-loaded `AgentPanel` with `React.lazy` + `Suspense`.
3. **Task 3 – Express REST API & JWT Auth:** Built all 8 required endpoints, 4 custom middlewares (`requestLogger`, `authGuard`, `authorize`, `validateParcel`), bcrypt password hashing, 1-hour JWTs, 404 handler, and global error handler.
4. **Task 4 – MongoDB & Mongoose:** Created `Customer`, `Hub`, and `Parcel` schemas with timestamps, validations, `select: false` on password, `ObjectId` references, `.populate()`, compound index `{ customerId: 1, createdAt: -1 }`, seed script, and strict parcel status transitions.
5. **Task 5 – Caching & Event-Driven Processing:** Cached `GET /api/v1/hubs` for 60s with `node-cache` (`X-Cache: HIT/MISS` + invalidation on `PATCH /api/v1/hubs/:id`) and implemented a non-blocking `EventEmitter` (`parcel-booked` event with 2-second simulated SMS delay).

---

## 2. Important Files & Their Purpose

| File | Purpose |
|---|---|
| `backend/server.js` | Starts Express, mounts middlewares/routes, handles 404 and global errors |
| `backend/models/Customer.js` | User schema (`password` hidden with `select: false`) |
| `backend/models/Hub.js` | Courier hub schema (`code` unique uppercase, `isOperational` flag) |
| `backend/models/Parcel.js` | Parcel schema with `Customer` & `Hub` refs + compound index |
| `backend/middleware/authGuard.js` | Checks `Bearer <token>` header and verifies JWT |
| `backend/middleware/authorize.js` | Checks `req.user.role` (returns `403` if unauthorized) |
| `backend/middleware/validateParcel.js` | Validates parcel input before hitting the database |
| `backend/events/parcelEvents.js` | Custom `EventEmitter` class exporting one shared instance |
| `backend/listeners/notificationListener.js` | Handles `parcel-booked` asynchronously with 2s delay |
| `frontend/src/context/AuthContext.jsx` | Global auth state (`user`, `token`, `login`, `logout`) |
| `frontend/src/components/ProtectedRoute.jsx` | Guards logged-in routes and redirects non-agents from `/agent` to `/my-parcels` |
| `frontend/src/components/ParcelCard.jsx` | Displays parcel details, status badge, `EXPRESS` tag, and conditional `Cancel` button |
| `frontend/src/App.jsx` | Defines routes and lazy-loads `AgentPanel` inside `<Suspense>` |

---

## 3. How Authentication Works (Simple)
1. **Register:** Customer submits name, email, and password. Backend hashes password with `bcrypt.hash(password, 10)`, saves user with `role: 'customer'`, and signs a 1-hour JWT.
2. **Login:** Backend finds user with `.select('+password')`, checks password with `bcrypt.compare()`, and returns a JWT + user object (without password).
3. **Protected Requests:** Frontend saves token in `AuthContext` + `localStorage` and sends `Authorization: Bearer <token>` on every API call. If the server returns `401`, the frontend calls `logout()` and redirects to `/login`.

---

## 4. How an API Request Flows
```text
Client Request
  → cors() + express.json() + requestLogger
  → authGuard (checks JWT)
  → authorize('agent') (checks role, if needed)
  → validateParcel (checks body, if booking)
  → Route Handler (queries/updates MongoDB)
  → JSON Response (or next(err) → Global Error Handler)
```

---

## 5. MongoDB Relationships & Indexing
- Each `Parcel` stores `customerId` (pointing to `Customer`) and `originHubId` (pointing to `Hub`) as `ObjectId` references.
- When fetching parcels, `.populate('originHubId', 'name code city isOperational')` automatically replaces the hub ID with the full hub object.
- Compound index `{ customerId: 1, createdAt: -1 }` makes `GET /api/v1/parcels/my` (filter by customer + sort newest first) fast without scanning the whole collection.

---

## 6. How Caching Works (`node-cache`)
- First `GET /api/v1/hubs` checks key `hubs:all` → not found → fetches from MongoDB, saves in memory for 60 seconds, sets `X-Cache: MISS`.
- Next `GET /api/v1/hubs` within 60 seconds finds `hubs:all` in memory → skips MongoDB, sets `X-Cache: HIT`.
- When an agent runs `PATCH /api/v1/hubs/:id`, `cache.del('hubs:all')` deletes the old entry so the next request fetches fresh data.

---

## 7. How EventEmitter Works
- `parcelEvents.js` exports one shared instance of `class ParcelEvents extends EventEmitter {}`.
- After saving a parcel in `POST /api/v1/parcels`, the route calls `parcelEvents.emit('parcel-booked', { trackingId, destinationCity, customerEmail })`.
- `notificationListener.js` logs `[NOTIFY] start`, schedules a 2-second `setTimeout`, and logs `[NOTIFY] done`. Because `setTimeout` is non-blocking, Express immediately sends HTTP `201` to the user without waiting 2 seconds.

---

## 8. Important Viva Questions & Short Answers

1. **Why do we calculate the parcel charge on the backend if the frontend already calculates it?**  
   Frontend calculation is only for user preview and can be tampered with in DevTools. The backend always recalculates the charge to guarantee accurate pricing.
2. **Why does `Customer.password` have `select: false`?**  
   So MongoDB queries never accidentally return password hashes in API responses unless `.select('+password')` is explicitly requested during login.
3. **What is the difference between `401 Unauthorized` and `403 Forbidden`?**  
   `401` means the user is not logged in (missing/invalid token). `403` means the user is logged in, but their role does not allow that action (e.g., customer trying to access an agent endpoint).
4. **Why do we use `Link` instead of `<a>` in React Router?**  
   `<a>` triggers a full browser page reload and resets React state. `<Link>` updates the URL and renders the new component client-side without reloading.
5. **What does `React.lazy` with `Suspense` achieve?**  
   It splits `AgentPanel` into a separate JS bundle (`AgentPanel-*.js`) that is downloaded only when an agent visits `/agent`, reducing the initial bundle size for regular customers.
6. **Why do we filter parcels on the frontend instead of calling the API again?**  
   All of the user's parcels are already loaded in React state, so filtering in memory is instant and avoids unnecessary server/database load.
7. **Why do we invalidate the cache on `PATCH /api/v1/hubs/:id`?**  
   Otherwise, users would keep seeing outdated hub data for up to 60 seconds even after an agent disabled or enabled a hub.
8. **Why won't `node-cache` and `EventEmitter` work well across 3 load-balanced servers?**  
   Both live inside a single server's RAM. With 3 instances, caches become inconsistent and events stay trapped in one process. Use Redis for shared caching and RabbitMQ/BullMQ for distributed events.
