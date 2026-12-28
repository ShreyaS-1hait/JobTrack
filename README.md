# JobTrack

A full-stack job application tracker with a companion browser extension. Save postings in one click, move applications from applied to offer, and keep your interview notes next to each role instead of juggling spreadsheets.

## Live Links

- **Web App:** https://jobtrack-seven-xi.vercel.app
- **API:** https://jobtrack-c9iq.onrender.com

---

## Features

- **Save postings in one click** with the browser extension and track each role from applied to offer.
- **Table and Kanban board views** with drag-and-drop status changes, inline status dropdowns, search, sort, and platform filtering.
- **Keep notes with each job** inside a slide-over detail drawer alongside descriptions, direct posting links, applied dates, and timestamps.
- **15 supported job sites** with subtle platform tags and automatic link cleaning:
  `LinkedIn`, `Indeed`, `Glassdoor`, `Wellfound`, `HiringCafe`, `Himalayas`, `Y Combinator Jobs`, `We Work Remotely`, `Welcome to the Jungle`, `ZipRecruiter`, `Naukri`, `Internshala`, `Company Site`, `Referral`, and `Other`.
- **Pipeline overview** showing total and per-status counts (`Applied`, `Assessment`, `Interview`, `Selected`, `Rejected`), active count, and Interview/Selected rates.
- **Per-user accounts & authentication:**
  - Email and password sign-up with a live 5-rule password checklist and independent show/hide password toggles.
  - One-click **Google Sign-In** (also synced automatically with the browser extension).
  - **Forgot Password / Reset Password** flow with expiring single-use reset links.
  - All job applications and counts are scoped privately to the signed-in user.

> **Password reset email note:** On the free tier, the default Resend sender (`onboarding@resend.dev`) only delivers reset emails to the Resend account owner's email address until a custom sending domain is verified in Resend. Locally (when `RESEND_API_KEY` is unset), the server prints the reset link directly in the terminal.

---

## Browser Extension (JobTrack Quick Add)

Save job postings from supported sites straight into your JobTrack account without copy-pasting.

### Install Steps
1. Download `jobtrack-extension.zip` from the latest GitHub Release ([`v1.0.0-extension`](https://github.com/ShreyaS-1hait/JobTrack/releases/tag/v1.0.0-extension)) and unzip it.
2. Open `chrome://extensions`, `brave://extensions`, or `edge://extensions` and turn **Developer mode** ON.
3. Click **Load unpacked** and select the unzipped `extension` folder.

Once loaded, click the extension icon to sign in with email/password or click **Continue with Google** (which opens the web app and syncs your session back automatically).

---

## Tech Stack

| Layer | Stack |
| --- | --- |
| **Frontend** | React 19, Vite 8, CSS3 (`/client`, port `5173`) |
| **Backend** | Node.js, Express 5, ES Modules (`/server`, port `5001`) |
| **Database** | MongoDB Atlas, Mongoose 9 |
| **Auth & Email** | JWT, `bcryptjs`, `google-auth-library` / `@react-oauth/google`, Resend HTTP API |
| **Extension** | Chrome Manifest V3 (`/extension`) |

---

## Project Structure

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
│   ├── index.html
│   ├── package.json
│   ├── public/
│   │   └── favicon.svg
│   └── src/
│       ├── App.css
│       ├── App.jsx
│       ├── index.css
│       ├── main.jsx
│       ├── api/
│       │   ├── http.js
│       │   └── jobs.js
│       ├── components/
│       │   ├── AuthScreen.jsx
│       │   ├── DeleteModal.jsx
│       │   ├── Icons.jsx
│       │   ├── JobBoard.jsx
│       │   ├── JobDrawer.jsx
│       │   ├── JobFilters.jsx
│       │   ├── JobModal.jsx
│       │   ├── JobTable.jsx
│       │   ├── LandingPage.css
│       │   ├── LandingPage.jsx
│       │   ├── PipelineInsights.jsx
│       │   ├── StatusBadge.jsx
│       │   └── SummaryCards.jsx
│       ├── constants/
│       │   └── statuses.js
│       ├── context/
│       │   └── AuthContext.jsx
│       └── utils/
│           └── format.js
├── server/
│   ├── .env.example
│   ├── package.json
│   ├── server.js
│   ├── config/
│   │   └── db.js
│   ├── controllers/
│   │   ├── authController.js
│   │   └── jobController.js
│   ├── middleware/
│   │   ├── authMiddleware.js
│   │   ├── errorHandler.js
│   │   └── validateObjectId.js
│   ├── models/
│   │   ├── Job.js
│   │   └── User.js
│   ├── routes/
│   │   ├── authRoutes.js
│   │   └── jobRoutes.js
│   └── utils/
│       ├── sendEmail.js
│       └── validatePassword.js
└── extension/
    ├── manifest.json
    ├── auth-bridge.js
    ├── popup.html
    ├── popup.js
    └── icons/
        ├── icon16.png
        ├── icon48.png
        └── icon128.png
```

---

## Local Setup

### Prerequisites
- **Node.js** v18+ (tested on Node `v22.14.0`)
- **npm**
- A **MongoDB Atlas** connection string

### 1. Clone the repository
```bash
git clone https://github.com/ShreyaS-1hait/JobTrack.git
cd JobTrack
```

### 2. Configure the backend (`/server`)
```bash
cd server
npm install
cp .env.example .env
```

Set these values in `server/.env`:
```env
PORT=5001
MONGODB_URI=your_mongodb_atlas_connection_string
JWT_SECRET=your_long_random_jwt_secret
CLIENT_ORIGIN=http://localhost:5173
GOOGLE_CLIENT_ID=your_google_oauth_client_id
RESEND_API_KEY=your_resend_api_key
EMAIL_FROM=JobTrack <onboarding@resend.dev>
```

- `CLIENT_ORIGIN` accepts a comma-separated list of allowed frontend origins (`http://localhost:5173` and `chrome-extension://` origins are always allowed).
- `GOOGLE_CLIENT_ID` is only needed if you want Google Sign-In enabled.
- `RESEND_API_KEY` and `EMAIL_FROM` are optional for local development (reset links are logged to the server console when `RESEND_API_KEY` is omitted).

### 3. Configure the frontend (`/client`)
```bash
cd ../client
npm install
cp .env.example .env
```

Set these values in `client/.env`:
```env
VITE_API_BASE_URL=http://localhost:5001
VITE_GOOGLE_CLIENT_ID=your_google_oauth_client_id
```

- `VITE_GOOGLE_CLIENT_ID` is optional locally; the Google Sign-In button renders only when it is configured.

### 4. Run both servers
Start the backend and frontend in separate terminals:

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

### Useful Scripts
- **Backend (`/server`):** `npm start` (`node server.js`), `npm run dev` (`nodemon server.js`)
- **Frontend (`/client`):** `npm run dev`, `npm run build`, `npm run lint`, `npm run preview`

---

## API Overview

Base URL: `http://localhost:5001/api` (production: `https://jobtrack-c9iq.onrender.com/api`)

### Health
| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/health` | Server status and MongoDB connection state |

### Auth
| Method | Endpoint | Description |
| --- | --- | --- |
| `POST` | `/api/auth/register` | Create an account with name, email, and strong password |
| `POST` | `/api/auth/login` | Sign in with email and password |
| `POST` | `/api/auth/google` | Verify a Google ID token and sign in or create an account |
| `POST` | `/api/auth/forgot-password` | Request a 30-minute password reset link |
| `POST` | `/api/auth/reset-password` | Set a new password using a valid reset token |
| `GET` | `/api/auth/me` | Return the signed-in user (requires Bearer token) |

### Jobs (all protected with `Authorization: Bearer <token>`)
| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/jobs` | List the current user's jobs (`?status=`, `?q=`, `?sortBy=appliedDate\|createdAt`, `?order=asc\|desc`) and status `counts` |
| `GET` | `/api/jobs/:id` | Get one job owned by the current user |
| `POST` | `/api/jobs` | Create a job (`company`, `jobTitle`, `platform`, `status`, `location`, `appliedDate`, `jobUrl`, `description`, `notes`) |
| `PUT` | `/api/jobs/:id` | Update a job owned by the current user |
| `DELETE` | `/api/jobs/:id` | Delete a job owned by the current user |

---

## Screenshots

### Dashboard & Table View
![JobTrack Dashboard and Table View](screenshots/dashboard.png)

### Kanban Board View
![JobTrack Kanban Board View](screenshots/board.png)

### Job Detail Side Drawer
![JobTrack Job Detail Side Drawer](screenshots/drawer.png)

---

## Known Notes & Limitations

- Password reset emails use Resend's onboarding sender (`onboarding@resend.dev`) by default, which only delivers to the Resend account owner's email until a custom domain is verified.
- No automated test suite is included yet; flows are checked with ESLint, Vite production build, `node --check`, and manual testing.
