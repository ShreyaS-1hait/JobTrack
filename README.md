# JobTrack — Job Application Tracker

A full-stack **MERN** web application for tracking job applications, interview stages, and notes in one clean dashboard. Built for the **Frigga Cloud Labs Software Developer Intern** technical assessment.

---

## Features & Functionality

- **Full CRUD persistence** backed by **MongoDB Atlas** and Mongoose.
- **Dashboard summary cards** showing total applications and live counts for each status: `Applied`, `Assessment`, `Interview`, `Selected`, and `Rejected` (clickable to filter).
- **Pipeline Insights strip** displaying active pipeline count (`Applied + Assessment + Interview`), a color-coded segmented status breakdown bar, and Interview / Selection percentages.
- **Search, filter, and sort** powered by backend query parameters:
  - Case-insensitive search (`?q=`) by company or job title (debounced on the frontend).
  - Status filter tabs (`All`, `Applied`, `Assessment`, `Interview`, `Selected`, `Rejected`).
  - Sorting by `appliedDate` (`desc` / `asc`) or `createdAt` (`desc`).
- **Table ↔ Kanban Board view toggle** with a segmented switch next to Sort:
  - **Table view** (desktop table / stacked mobile cards).
  - **Board view** with 5 status columns matching `JOB_STATUSES` and horizontally scrollable columns on smaller screens.
- **Job Detail side drawer** that slides in from the right on row/card click (ignoring nested dropdown/button/link clicks), displaying full details, clickable job posting link, description, notes, timestamps (`createdAt` / `updatedAt`), and `Edit` / `Delete` actions.
- **Quick status updates** directly from each table row or Kanban card (`PUT /api/jobs/:id`), immediately updating position and summary counts.
- **Create / Edit modal** with client-side and server-side validation for required fields (`company`, `jobTitle`) and `http://` / `https://` `jobUrl` format, plus inline field-level error display.
- **Delete confirmation modal** and clear **loading** (skeleton), **empty**, **error**, and **toast notification** states throughout.

---

## Technologies Used

| Layer | Stack |
| --- | --- |
| **Frontend** | React 19, Vite 8, CSS3 (`/client`, port `5173`) |
| **Backend** | Node.js, Express 5 with ES Modules (`/server`, port `5001`) |
| **Database** | MongoDB Atlas, Mongoose 9 |
| **Tooling** | CodeZero (`frigga.code0`), Git / GitHub, ESLint, `curl` |

---

## Application Architecture

```text
JobTrack/
├── .gitignore
├── README.md
├── screenshots/
│   ├── dashboard.png
│   ├── board.png
│   └── drawer.png
├── client/
│   ├── .env.example
│   ├── eslint.config.js
│   ├── index.html
│   ├── package.json
│   ├── vite.config.js
│   ├── public/
│   │   ├── favicon.svg
│   │   └── icons.svg
│   └── src/
│       ├── App.css
│       ├── App.jsx
│       ├── index.css
│       ├── main.jsx
│       ├── api/
│       │   └── jobs.js
│       ├── components/
│       │   ├── DeleteModal.jsx
│       │   ├── Icons.jsx
│       │   ├── JobBoard.jsx
│       │   ├── JobDrawer.jsx
│       │   ├── JobFilters.jsx
│       │   ├── JobModal.jsx
│       │   ├── JobTable.jsx
│       │   ├── PipelineInsights.jsx
│       │   ├── StatusBadge.jsx
│       │   └── SummaryCards.jsx
│       ├── constants/
│       │   └── statuses.js
│       └── utils/
│           └── format.js
└── server/
    ├── .env.example
    ├── package.json
    ├── server.js
    ├── config/
    │   └── db.js
    ├── controllers/
    │   └── jobController.js
    ├── middleware/
    │   ├── errorHandler.js
    │   └── validateObjectId.js
    ├── models/
    │   └── Job.js
    └── routes/
        └── jobRoutes.js
```

---

## Setup & Installation

### Prerequisites
- **Node.js** v18+ (tested on Node `v22.14.0`)
- **npm**
- A **MongoDB Atlas** connection string (URI)

### 1. Clone the repository
```bash
git clone <your-repo-url>
cd JobTrack
```

### 2. Configure the backend (`/server`)
```bash
cd server
npm install
cp .env.example .env
```

Update `server/.env` with your MongoDB Atlas URI:
```env
PORT=5001
MONGODB_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/<dbname>?retryWrites=true&w=majority
CLIENT_URL=http://localhost:5173
```

> **Note:** `server/config/db.js` reads `process.env.MONGODB_URI` (and `CLIENT_URL` defaults to `http://localhost:5173` if omitted). `server/package.json` uses ES module syntax throughout (Node 22 auto-detects ESM; adding `"type": "module"` removes Node's `MODULE_TYPELESS_PACKAGE_JSON` warning if desired).

### 3. Configure the frontend (`/client`)
```bash
cd ../client
npm install
cp .env.example .env
```

`client/.env` contains:
```env
VITE_API_URL=http://localhost:5001/api
```

### 4. Run both servers
Start the backend and frontend in two separate terminals:

```bash
# Terminal 1 — Backend API (http://localhost:5001)
cd server
npm run dev
```

```bash
# Terminal 2 — Frontend UI (http://localhost:5173)
cd client
npm run dev
```

Additional useful scripts:
- **Backend:** `npm start` (`node server.js`), `npm run dev` (`nodemon server.js`)
- **Frontend:** `npm run build` (`vite build`), `npm run lint` (`eslint .`), `npm run preview` (`vite preview`)

---

## API Endpoints & Verified `curl` Testing

Base URL: `http://localhost:5001/api`

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/health` | Returns server status and Mongoose connection `readyState` |
| `GET` | `/api/jobs` | Lists jobs with optional `?status=`, `?q=`, `?sortBy=appliedDate\|createdAt`, `?order=asc\|desc`, plus global status `counts` |
| `GET` | `/api/jobs/:id` | Returns a single job by ObjectId (`validateObjectId` middleware) |
| `POST` | `/api/jobs` | Creates a new job using whitelisted fields (`201 Created`) |
| `PUT` | `/api/jobs/:id` | Updates whitelisted fields with `{ new: true, runValidators: true }` |
| `DELETE` | `/api/jobs/:id` | Deletes a job by ObjectId |

### Sample `curl` Commands

```bash
# Health check
curl http://localhost:5001/api/health

# Fetch all jobs (with optional filter, search, and sort)
curl http://localhost:5001/api/jobs
curl "http://localhost:5001/api/jobs?status=Applied&q=frigga&sortBy=appliedDate&order=desc"

# Create a job
curl -X POST http://localhost:5001/api/jobs \
  -H "Content-Type: application/json" \
  -d '{
    "company": "Frigga Cloud",
    "jobTitle": "Software Developer Intern",
    "location": "Bengaluru",
    "status": "Applied",
    "appliedDate": "2026-12-16",
    "jobUrl": "https://www.frigga.cloud/",
    "description": "Full-stack MERN technical assessment role.",
    "notes": "Submitted assessment."
  }'

# Get, update, and delete by ID (replace <ID> with the returned _id)
curl http://localhost:5001/api/jobs/<ID>

curl -X PUT http://localhost:5001/api/jobs/<ID> \
  -H "Content-Type: application/json" \
  -d '{"status": "Interview", "notes": "Interview scheduled"}'

curl -X DELETE http://localhost:5001/api/jobs/<ID>

# Invalid ObjectId & validation error checks
curl http://localhost:5001/api/jobs/invalid-id
curl -X POST http://localhost:5001/api/jobs \
  -H "Content-Type: application/json" \
  -d '{"company": "", "jobTitle": "", "jobUrl": "not-a-url"}'
```

### Verified Test Results

| Test Case | Result |
| --- | --- |
| `GET /api/health` | `200 OK` — `readyState: 1`, `state: "connected"` |
| `GET /api/jobs` | `200 OK` — returns `{ jobs, counts }` |
| `POST` → `GET` → `PUT` → `DELETE /api/jobs` | All succeeded (`201` / `200`) and persisted in MongoDB Atlas |
| `GET /api/jobs/invalid-id` | `400 Bad Request` — `Invalid job ID format` |
| `POST /api/jobs` with empty `company`/`jobTitle` and invalid `jobUrl` | `400 Bad Request` — field-level `errors` object |

---

## Screenshots

### Dashboard & Table View
![JobTrack Dashboard and Table View](screenshots/dashboard.png)

### Kanban Board View
![JobTrack Kanban Board View](screenshots/board.png)

### Job Detail Side Drawer
![JobTrack Job Detail Side Drawer](screenshots/drawer.png)

---

## AI Development Experience (CodeZero — `frigga.code0`)

Used **CodeZero (`frigga.code0`)** alongside manual terminal verification to inspect repository health, trace dependencies, and validate backend guardrails:

1. **Git Tree & Repository Scope Audit:** Used CodeZero's Git Tree to inspect commit history and unstaged changes, which helped catch that Git had initially been initialized in `~` (commit `b563bfb`). Independently removed `~/.git`, added a root `.gitignore`, and re-initialized Git cleanly inside `JobTrack` (commit `0badebe`).
2. **Code Graph & Import Verification:** Checked CodeZero's Graph view to trace dependencies across `/client` and `/server`. While indexing was still completing (`0 nodes · 0 edges`), independently verified via `grep` that `server/controllers/jobController.js` imports `../models/Job.js` with matching casing for Linux/ESM portability.
3. **Middleware & Route Audit:** Verified `server/routes/jobRoutes.js` attaches `validateObjectId` to all `:id` routes (`GET`, `PUT`, `DELETE`), and confirmed via `curl` that `/api/jobs/invalid-id` returns HTTP `400`.
4. **Validation & Error-Handling Verification:** Verified the flow from `Job.js` → `jobController.js` → `errorHandler.js` using malformed `POST /api/jobs` payloads, confirming HTTP `400` with clean field-level messages.

> After relocating `.git` out of `~`, CodeZero's Git Tree displayed a stale `.git` cache error. Running `git status -s && git rev-parse --short HEAD` directly in `JobTrack/` confirmed the repository is properly rooted and healthy at `0badebe`.

---

## Known Limitations

- **No authentication or multi-user accounts** — intended as a single-user local tracker for this assessment.
- **Local development CORS configuration** — defaults to `http://localhost:5173` (configurable via `CLIENT_URL` in `server/.env`).
- **No automated test suite yet** — backend endpoints and UI flows were manually verified via `curl`, ESLint, Vite production build, and browser testing.
