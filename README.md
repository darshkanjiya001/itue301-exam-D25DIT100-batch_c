# SwiftParcel – Courier Booking & Tracking System

**Course:** ITUE301 – Advanced Web Development Frameworks (CHARUSAT)  
**Examination:** External Practical Examination (Set A)  
**Repository:** https://github.com/darshkanjiya001/itue301-exam-D25DIT100-batch_c

---

## 1. Project Overview
SwiftParcel is a full-stack courier booking and tracking web application. Customers can register/login, calculate parcel charges dynamically, book parcels from operational hubs, filter their parcels by status, and cancel booked parcels. Agents can manage hub operational status and advance parcel delivery statuses in strict sequential order.

---

## 2. Technologies Used
- **Frontend:** React 18, Vite, React Router v6, Fetch API
- **Backend:** Node.js, Express.js
- **Database:** MongoDB, Mongoose
- **Authentication & Security:** JWT (`jsonwebtoken`, 1h expiry), `bcryptjs`
- **Caching & Events:** `node-cache`, Node.js `EventEmitter`

---

## 3. Folder Structure
```text
examawdf/
├── .gitignore
├── README.md
├── IMPLEMENTATION_GUIDE.md
├── backend/
│   ├── .env.example
│   ├── package.json
│   ├── server.js
│   ├── seed.js
│   ├── config/
│   │   └── db.js
│   ├── models/
│   │   ├── Customer.js
│   │   ├── Hub.js
│   │   └── Parcel.js
│   ├── middleware/
│   │   ├── requestLogger.js
│   │   ├── authGuard.js
│   │   ├── authorize.js
│   │   └── validateParcel.js
│   ├── routes/
│   │   ├── authRoutes.js
│   │   ├── hubRoutes.js
│   │   └── parcelRoutes.js
│   ├── events/
│   │   └── parcelEvents.js
│   └── listeners/
│       └── notificationListener.js
└── frontend/
    ├── .env.example
    ├── index.html
    ├── package.json
    ├── vite.config.js
    └── src/
        ├── main.jsx
        ├── App.jsx
        ├── api.js
        ├── index.css
        ├── context/
        │   └── AuthContext.jsx
        ├── components/
        │   ├── NavBar.jsx
        │   ├── ProtectedRoute.jsx
        │   └── ParcelCard.jsx
        └── pages/
            ├── LoginPage.jsx
            ├── BookParcelPage.jsx
            ├── MyParcelsPage.jsx
            └── AgentPanel.jsx
```

---

## 4. Setup & Execution

### MongoDB Setup
1. Ensure MongoDB is running locally on `mongodb://127.0.0.1:27017/swiftparcel` (or set a MongoDB Atlas URI in `backend/.env`).
2. Seed 3 hubs (including 1 non-operational hub), 1 agent account, and 1 demo customer:
```bash
cd backend
npm run seed
```
Seeded accounts:
- **Agent:** `agent@swiftparcel.com` / `agent123`
- **Customer:** `customer@swiftparcel.com` / `customer123`

### Environment Variables
- Copy `backend/.env.example` to `backend/.env`:
```env
MONGO_URI=mongodb://127.0.0.1:27017/swiftparcel
JWT_SECRET=your_secret_key
PORT=5000
```
- Copy `frontend/.env.example` to `frontend/.env`:
```env
VITE_API_URL=http://localhost:5000/api/v1
```

### Backend Installation & Run
```bash
cd backend
npm install
npm run seed
npm start
```
Backend runs at `http://localhost:5000`.

### Frontend Installation & Run
```bash
cd frontend
npm install
npm run dev
```
Frontend runs at `http://localhost:5173`.

---

## 5. API Endpoint Documentation

| Method | Endpoint | Access | Description |
|---|---|---|---|
| `POST` | `/api/v1/auth/register` | Public | Register a new customer (`role: "customer"`) |
| `POST` | `/api/v1/auth/login` | Public | Authenticate user and return 1-hour JWT |
| `GET` | `/api/v1/hubs` | Public | List all hubs (cached with `node-cache`, TTL 60s, `X-Cache` header) |
| `PATCH` | `/api/v1/hubs/:id` | Agent | Update hub details/operational flag & invalidate `hubs:all` cache |
| `POST` | `/api/v1/parcels` | Customer/Agent | Validate operational hub, compute charge on server, save parcel (`201`), emit `parcel-booked` |
| `GET` | `/api/v1/parcels/my` | Customer/Agent | Get logged-in user's parcels (with populated `originHubId`) |
| `GET` | `/api/v1/parcels` | Agent | List all parcels for Agent Panel management |
| `PATCH` | `/api/v1/parcels/:id/cancel` | Owner | Cancel parcel only if current status is `booked` |
| `PATCH` | `/api/v1/parcels/:id/status` | Agent | Advance status strictly: `booked → in-transit → out-for-delivery → delivered` |

---

## 6. Richardson Maturity Model (RMM) Level
**Level 2 (HTTP Verbs & Status Codes)**  
The API organizes endpoints around distinct resource URIs (`/api/v1/hubs`, `/api/v1/parcels`) and uses proper HTTP methods (`GET`, `POST`, `PATCH`) together with standard status codes (`200`, `201`, `400`, `401`, `403`, `404`, `409`, `500`). It does not reach Level 3 because responses do not include HATEOAS hypermedia links.

---

## 7. Frontend Bundle Size Comparison (Before vs. After Lazy Loading)

| Metric | Before Lazy Loading | After Lazy Loading (`React.lazy`) |
|---|---|---|
| Main JS Bundle (`index-*.js`) | `176.37 kB` (gzip `56.91 kB`) | `175.08 kB` (gzip `57.04 kB`) |
| Separate `AgentPanel` Chunk | None (bundled in main JS) | `AgentPanel-_An8mnbe.js` — `2.76 kB` (gzip `0.99 kB`) |
| Main CSS Bundle | `3.34 kB` (gzip `1.18 kB`) | `3.34 kB` (gzip `1.18 kB`) |

Customers never download `AgentPanel-_An8mnbe.js`; it is fetched on demand only when an agent navigates to `/agent`.

---

## 8. Cache Performance Measurements (`GET /api/v1/hubs`)

Measured across 3 cycles (cache invalidated via `PATCH /api/v1/hubs/:id` between runs):

| Run | MISS (`X-Cache: MISS`) Client / Server | HIT (`X-Cache: HIT`) Client / Server |
|---|---|---|
| Run 1 | `24.36 ms` / `7 ms` | `10.91 ms` / `3 ms` |
| Run 2 | `10.20 ms` / `3 ms` | `8.81 ms` / `1 ms` |
| Run 3 | `10.18 ms` / `3 ms` | `8.40 ms` / `1 ms` |
| **Average** | **`14.91 ms` / `4.33 ms`** | **`9.37 ms` / `1.67 ms`** |

### Non-Blocking EventEmitter Proof
- `[NOTIFY] start`: `08:02:12.537Z`
- `POST /api/v1/parcels` HTTP `201` completed: `08:02:12.538Z` (`15 ms`)
- `[NOTIFY] done`: `08:02:14.542Z` (2 seconds later, proving the API does not wait for notification delivery)

---

## 9. Scaling Analysis
Running `node-cache` across three backend instances causes inconsistent data because each instance keeps its own in-memory cache, so invalidating `hubs:all` on one server leaves stale entries on the other two. Similarly, an in-process `EventEmitter` only delivers events inside the single Node process that emitted them and loses pending notifications if that instance crashes or restarts. To scale horizontally, replace `node-cache` with a shared distributed cache like **Redis** and replace `EventEmitter` with a durable message broker/queue like **RabbitMQ**, **Kafka**, or **Redis + BullMQ**. Moving both cache and event state outside the application process keeps all three backend servers **stateless**, allowing a load balancer to route any request to any instance safely.

---

## 10. Examination Evidence & Submission Checklist
- [ ] Screenshot of Login / Register page and Book Parcel page (showing live charge calculation & `trackingId`)
- [ ] Screenshot of My Parcels page (coloured badges, `EXPRESS` tag, `Cancel` button only on `booked`, status filtering)
- [ ] Screenshot of Agent Panel (parcel status update + hub toggle)
- [ ] Screenshot of DevTools Network tab on **Slow 3G** showing separate `AgentPanel-*.js` chunk loading on `/agent`
- [ ] Screenshot of `GET /api/v1/hubs` response headers showing `X-Cache: MISS` and `X-Cache: HIT`
- [ ] Screenshot of backend terminal showing `POST /api/v1/parcels 201` finishing before `[NOTIFY] done`
- [ ] PDF Report saved as **`D25DIT100_SetA_Report.pdf`**
- [ ] Public GitHub URL + final commit SHA submitted in the faculty Google Form
