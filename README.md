# HireHub — Full-Stack Job Portal

![Node.js](https://img.shields.io/badge/Node.js-20+-339933?logo=node.js&logoColor=white)
![Express](https://img.shields.io/badge/Express-4-000000?logo=express&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-Mongoose%208-47A248?logo=mongodb&logoColor=white)
![React](https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=black)
![JWT](https://img.shields.io/badge/Auth-JWT-d63aff?logo=jsonwebtokens&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-5-646CFF?logo=vite&logoColor=white)

**HireHub** is a complete, two-sided job portal built with the **MERN stack** (MongoDB, Express, React, Node.js). Employers post openings and run a real hiring pipeline — **Applied → Shortlisted → Interview / Rejected** — while candidates search and filter jobs, apply with a cover note, save listings for later, withdraw applications, and watch every status change live. Authentication is JWT-based with strict role separation, passwords are bcrypt-hashed, auth endpoints are rate-limited, and the whole flow is covered by an automated end-to-end test suite (33 smoke checks + a 16-step run check) that boots the real server against a real database.

---

## Table of Contents

- [Features](#features)
- [Tech Stack](#tech-stack)
- [Screenshots](#screenshots)
- [Project Structure](#project-structure)
- [Prerequisites](#prerequisites)
- [Installation](#installation)
- [Environment Variables](#environment-variables)
- [Database Seed](#database-seed)
- [Running the App](#running-the-app)
- [API Reference](#api-reference)
- [Testing](#testing)
- [Deployment Notes](#deployment-notes)
- [Future Improvements](#future-improvements)
- [Author](#author)

---

## Features

### 👩‍💻 Candidate

- Register / log in with a candidate account (JWT auth)
- Browse jobs with **keyword search, location filter, job-type filter and pagination**
- Rich job detail pages — description, requirements, skills and public company info
- Apply in one click with an optional cover note — **one application per job** (duplicates return `400`)
- **My Applications** — every application with its live status badge and applied date
- **Withdraw an application** at any time (with confirmation) — it disappears from the employer's list too
- **Save / unsave jobs** and revisit them under Saved Jobs

### 🏢 Employer

- Register / log in with an employer account (company name captured at signup)
- Post jobs with type, work mode, salary, skills and a company profile
- Edit or delete **only your own** postings (ownership enforced on the API, not just hidden in the UI)
- Dashboard with a **live applicant count on every job card**
- Applicants view per job — read cover notes and move each applicant through the pipeline:
  **Applied → Shortlisted / Interview / Rejected** — candidates see the change instantly

### 🌐 General / Platform

- Role-based access control on every protected route (`401` unauthenticated, `403` wrong role or non-owner)
- **Rate limiting** on authentication endpoints (brute-force protection)
- `GET /api/health` liveness endpoint and a JSON `404` handler for unknown API routes
- Central JSON error handler with consistent HTTP status codes
- Friendly empty states, responsive hand-written CSS (no UI framework)
- Seed script with 10 realistic job listings and two ready-to-use demo accounts
- Automated verification: an HTTP smoke suite **and** a run check that seeds, boots the real server process, and serves the built client

---

## Tech Stack

| Layer        | Technology                                                        |
|--------------|-------------------------------------------------------------------|
| Frontend     | React 18, React Router v6, Vite 5, plain modern CSS (responsive)  |
| Backend      | Node.js, Express 4                                                |
| Database     | MongoDB with Mongoose 8 (models, unique compound indexes, aggregation) |
| Auth         | JWT (`jsonwebtoken`) + `bcryptjs` password hashing                |
| Security     | `express-rate-limit` on auth routes, role + ownership guards      |
| Testing      | Node test scripts using `mongodb-memory-server` + native `fetch`  |

---

## Screenshots

> 📸 Screenshots coming soon. Run the app locally (see [Running the App](#running-the-app)), log in with a demo account, and explore: job search home, job detail with apply box, candidate's My Applications, and the employer dashboard with live applicant counts.

---

## Project Structure

```
hirehub-job-portal/
├── README.md
├── .gitignore
├── server/
│   ├── server.js              # Express app, /api/health, JSON 404 + error handler (exports app)
│   ├── config/
│   │   └── db.js              # Mongoose connection helper
│   ├── models/
│   │   ├── User.js            # role: candidate | employer, savedJobs, bcrypt hashing
│   │   ├── Job.js             # job posting + company profile fields
│   │   └── Application.js     # unique (job, candidate) index, status enum
│   ├── middleware/
│   │   └── auth.js            # JWT protect + employerOnly / candidateOnly guards
│   ├── routes/
│   │   ├── auth.js            # register / login / me (rate-limited)
│   │   ├── jobs.js            # public search, CRUD, /mine with applicantsCount
│   │   ├── applications.js    # apply, my, per-job applicants, status update, withdraw
│   │   └── users.js           # saved jobs
│   ├── data/
│   │   └── jobs.js            # 10 realistic seed jobs
│   ├── seeder.js              # npm run seed
│   ├── test/
│   │   ├── smoke.test.js      # 33-check HTTP smoke suite (npm test)
│   │   └── run-check.js       # seed + real server boot + client preview (npm run run-check)
│   ├── .env.example
│   └── package.json
└── client/
    ├── index.html             # title, meta description, inline SVG favicon
    ├── vite.config.js         # dev server on :5173, /api proxy to :5000
    ├── package.json
    └── src/
        ├── main.jsx
        ├── App.jsx            # routes + protected/role route wrappers
        ├── api.js             # fetch wrapper that attaches the JWT
        ├── index.css          # hand-written responsive styles
        ├── context/
        │   └── AuthContext.jsx
        ├── components/
        │   ├── Header.jsx
        │   ├── JobCard.jsx
        │   ├── StatusBadge.jsx
        │   └── FilterBar.jsx
        └── pages/
            ├── Home.jsx               # job search + filters
            ├── JobDetail.jsx          # detail + apply box
            ├── Login.jsx
            ├── Register.jsx
            ├── PostJob.jsx            # create / edit job
            ├── EmployerDashboard.jsx  # my jobs, applicant counts, pipeline
            ├── MyApplications.jsx     # my applications + withdraw
            └── SavedJobs.jsx
```

---

## Prerequisites

| Tool    | Version  | Notes                                  |
|---------|----------|----------------------------------------|
| Node.js | 18+ (20+ recommended) | includes npm            |
| npm     | 9+       | ships with Node.js                     |
| MongoDB | 6+       | local install **or** a free [MongoDB Atlas](https://www.mongodb.com/atlas) cluster |

> No global packages are needed — everything installs locally with `npm install`.

---

## Installation

### 1. Clone the repository

```bash
git clone https://github.com/shibbux/hirehub-job-portal.git
cd hirehub-job-portal
```

### 2. Install the server dependencies

```bash
cd server
npm install
```

### 3. Install the client dependencies

```bash
cd ../client
npm install
```

### 4. Configure the environment ⚠️ don't skip this step

```bash
cd ../server
cp .env.example .env
# then edit .env — set MONGO_URI and a strong JWT_SECRET (see below)
```

> If you skip this, the server still starts in **dev fallback mode** (local
> MongoDB + a built-in dev JWT secret) and prints loud `⚠` warnings — fine for
> a quick look, **not** safe for deployment. Always create the `.env` for real use.

---

## Environment Variables

Server configuration lives in `server/.env`:

| Variable     | Required | Example                                | Description                          |
|--------------|----------|----------------------------------------|--------------------------------------|
| `MONGO_URI`  | Recommended | `mongodb://127.0.0.1:27017/hirehub` | MongoDB connection string. If unset, falls back to this local URI with a startup warning |
| `JWT_SECRET` | Recommended | `change-this-to-a-long-random-string` | Secret used to sign JWTs. If unset, a built-in **dev-only** fallback is used with a startup warning — never deploy without a real secret |
| `PORT`       | ❌       | `5000`                                 | API port (default `5000`)            |

If MongoDB is unreachable at startup, the server exits with one clear line
telling you to check that MongoDB is running and that `MONGO_URI` is correct —
no stack dump to dig through.

Example `server/.env`:

```env
MONGO_URI=mongodb://127.0.0.1:27017/hirehub
JWT_SECRET=change-this-to-a-long-random-string
PORT=5000
```

Client (optional): set `VITE_API_URL` in `client/.env` only if the API is hosted on a different origin. By default the Vite dev proxy forwards `/api` to `http://localhost:5000`, so no client config is needed for local development.

---

## Database Seed

Load 10 realistic job listings plus two demo accounts:

```bash
cd server
npm run seed
```

> ⚠️ The seeder **wipes** the `users`, `jobs` and `applications` collections before inserting — run it only against a development database.

Demo accounts created by the seeder:

| Role      | Email                   | Password      | Can do                                              |
|-----------|-------------------------|---------------|-----------------------------------------------------|
| Employer  | `employer@hirehub.dev`  | `password123` | Owns all 10 seeded jobs, reviews applicants, updates statuses |
| Candidate | `candidate@hirehub.dev` | `password123` | Applies, saves jobs, tracks and withdraws applications |

---

## Running the App

You need **two terminals** — one for the API, one for the client.

**Terminal 1 — API server** (from `server/`):

```bash
npm start          # production-style start
# or, during development:
npm run dev        # same entry point, restart manually on changes
```

API is live at **http://localhost:5000** — check it:

```bash
curl http://localhost:5000/api/health
# {"status":"ok","app":"HireHub API"}
```

**Terminal 2 — React client** (from `client/`):

```bash
npm run dev
```

Open **http://localhost:5173** in your browser and log in with a demo account.

**Production build of the client:**

```bash
cd client
npm run build      # outputs to client/dist/
npm run preview    # serves the build locally (default http://localhost:4173)
```

---

## API Reference

Base URL: `http://localhost:5000/api` · All protected routes need `Authorization: Bearer <JWT>`.

| Method   | Endpoint                        | Auth / Role        | Description                                                                 |
|----------|---------------------------------|--------------------|-----------------------------------------------------------------------------|
| GET      | `/health`                       | —                  | Liveness check → `{ status: "ok" }`                                         |
| POST     | `/auth/register`                | — (rate-limited)   | Register `{ name, email, password, role, company? }` → user + JWT           |
| POST     | `/auth/login`                   | — (rate-limited)   | Login `{ email, password }` → user + JWT (`401` on bad credentials)         |
| GET      | `/auth/me`                      | Any user           | Current user's profile                                                      |
| GET      | `/jobs?keyword=&location=&type=&page=&limit=` | —        | Public job list with search, filters and pagination                         |
| GET      | `/jobs/:id`                     | —                  | Job detail with public company info                                         |
| GET      | `/jobs/mine`                    | Employer           | My postings, each with a live `applicantsCount`                             |
| POST     | `/jobs`                         | Employer           | Create a job                                                                |
| PUT      | `/jobs/:id`                     | Employer (owner)   | Edit a job (`403` if not the owner)                                         |
| DELETE   | `/jobs/:id`                     | Employer (owner)   | Delete a job (`403` if not the owner)                                       |
| POST     | `/applications`                 | Candidate          | Apply `{ jobId, coverNote }` → `201` (duplicate → `400`)                    |
| GET      | `/applications/my`              | Candidate          | My applications with live status                                            |
| GET      | `/applications/job/:jobId`      | Employer (owner)   | Applicants for one of my jobs                                               |
| PUT      | `/applications/:id/status`      | Employer (owner)   | Update status — `Applied`, `Shortlisted`, `Interview`, `Rejected` (other values → `400`) |
| DELETE   | `/applications/:id`             | Candidate (owner)  | **Withdraw** my application (`403` for anyone else, `404` if already gone)  |
| GET      | `/users/saved`                  | Candidate          | My saved jobs                                                               |
| POST     | `/users/saved/:jobId`           | Candidate          | Save a job                                                                  |
| DELETE   | `/users/saved/:jobId`           | Candidate          | Unsave a job                                                                |
| *        | `/api/*` (unknown)              | —                  | JSON `404` — `{ message: "Route not found: ..." }`                          |

---

## Testing

Two automated suites, both running against **in-memory MongoDB** — no local database setup needed.

### Smoke test — `npm test`

Boots the real Express app on an ephemeral port and exercises **every endpoint over HTTP**, including the negative paths:

```bash
cd server
npm test
```

Coverage (33 checks): register + login for both roles · **wrong password → 401** · no-token → 401 · rate-limit headers present on auth responses · employer posts a job → 201 · candidate posting a job → 403 · public list + keyword search (+ empty-result case) · apply → 201 with status `Applied` · **duplicate application → 400** · employer views applicants · status update to Shortlisted is visible to the candidate · **invalid status → 400** · **another employer editing/deleting the job → 403** · health endpoint · **unknown route → JSON 404** · **withdrawing someone else's application → 403** · employer attempting withdraw → 403 · candidate withdraws → 200, application gone from both sides, second withdraw → 404 · `applicantsCount` present on `/jobs/mine` · save / list / unsave jobs.

### Run check — `npm run run-check`

Proves the app runs the way a developer would run it — as **real processes**, not just an imported app:

```bash
cd server
npm run run-check
```

It starts an in-memory MongoDB, runs the **real seeder** as a child process, boots the **real server** (`node server.js`) on port 5057, logs in with both **demo accounts**, verifies the 10 seeded jobs, applies, checks the employer's live `applicantsCount`, withdraws, then **builds the client and serves it with `vite preview`**, fetching the page to confirm the app shell and title.

### Latest results

```
Smoke test: 33 passed, 0 failed, 33 total
Run check:  16 passed, 0 failed, 16 total
Client build (vite build): ✓ 48 modules transformed, built successfully
```

---

## Deployment Notes

- **API:** deploy `server/` to any Node host (Render, Railway, a VPS). Set `MONGO_URI` (Atlas), `JWT_SECRET` and `PORT` as environment variables — never commit `.env`.
- **Database:** MongoDB Atlas free tier works out of the box; whitelist the host's IP (or `0.0.0.0/0` for serverless hosts).
- **Client:** `npm run build` produces a static bundle in `client/dist/` — host it on Netlify/Vercel/GitHub Pages and set `VITE_API_URL` to the deployed API origin (the dev proxy is dev-only).
- Put the API behind HTTPS in production; the rate limiter and JWT auth assume a standard reverse-proxy setup.

---

## Future Improvements

- Resume file upload for candidates (S3 / Cloudinary)
- Email notifications on application status changes
- Admin panel with platform-wide moderation
- Advanced filters (salary range, skills, experience level) and job alerts
- Company profile pages with logos

---

## Author

**Shivam Kumar**
GitHub: [https://github.com/shibbux](https://github.com/shibbux)

Built as a portfolio project demonstrating full-stack MERN development — REST API design, JWT auth with role-based access, MongoDB aggregation, React state management, and automated end-to-end testing.
