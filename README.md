# Vitality — Wellness Challenges & Leaderboard

A full-stack wellness app where users join challenges, log daily activities, track progress, and compete on a points leaderboard. Suspicious submissions are flagged by rule-based checks instead of being silently rejected.

> **Status:** Working MVP. The core flow — register → join a challenge → log activity → complete it → earn points → appear on the leaderboard — is implemented end to end. The dashboard also returns the current activity streak and earned badges, and the profile page works.

**Live demo:** Not currently live — deployment is to be redeployed. The Railway URL that was previously hard-coded in the frontend — https://wellness-app-production-7916.up.railway.app/ — returned a Railway “404 Not Found” page on 28 Dec 2026 at 22:18 IST, both at `/` and at `/api/health` (no JSON, no login page). Do not share it as a live demo until the Railway deployment / domain provisioning is fixed and `/api/health` returns `{ "success": true }` again.

---

## Features

- **Authentication** — Register and log in with JWT authentication; passwords are hashed with bcryptjs and never returned by queries (`select: false`).
- **Challenges** — Browse active challenges, join one, and leave one you have joined.
- **Activity logging** — Log a daily value (steps, litres, minutes) for a joined challenge, with date and history filters (`from`, `to`, `challenge`) and pagination.
- **Progress tracking** — Per-challenge progress, percentage, and completion state on the dashboard, with progress rings in the UI.
- **Streaks & badges** — `GET /api/dashboard` returns the current streak (consecutive days with a non-suspicious activity) and all 7 badges with their earned state.
- **Points & leaderboard** — Points are awarded only when a challenge is completed. The leaderboard ranks all users by total points, tie-broken by completed challenges, and highlights the current user. It is paginated (`?page=&limit=`, default 20, max 100).
- **Dashboard** — One call (`GET /api/dashboard`) returns points, leaderboard position (tied points share a rank), active/completed challenges, the 5 most recent activities, streak, and badges.
- **Anti-cheat checks** — Flagged entries are saved for visibility but do not count toward progress or points. Caps are per-category (see below).
- **Profile** — View and update display name via `GET /api/profile` and `PUT /api/profile`.
- **Security** — `helmet` headers, rate limiting (100 requests / 15 min on auth, 300 / 15 min generally), and the server exits at startup if `JWT_SECRET` is missing.
- **Tests & CI** — Unit tests for streaks and badges using Node's built-in test runner, run on every push / pull request to `main` via GitHub Actions.

## Tech Stack

| Layer | Technology |
| --- | --- |
| Frontend | HTML, CSS, vanilla JavaScript (no framework / build step) |
| Backend | Node.js 20, Express 4.19 |
| Database | MongoDB with Mongoose 8.5 |
| Auth | JSON Web Tokens (`jsonwebtoken` 9), `bcryptjs` |
| Validation | `express-validator` 7 |
| Security | `helmet` 7, `express-rate-limit` 7 |
| Other | `cors`, `dotenv`, `mongodb` driver 7 |
| Tests / CI | Node built-in test runner (`node --test`), GitHub Actions |

## Project Structure

```text
backend/
  config/db.js            MongoDB connection (Mongoose)
  models/                 User, Challenge, Activity schemas
  controllers/            auth, challenge, activity, leaderboard,
                          dashboard, profile
  routes/                 auth, challenge, activity, leaderboard,
                          dashboard, profile
  middleware/             JWT auth, express-validator rules,
                          central error handler
  utils/                  antiCheat.js, badges.js, streak.js
  seed/seedChallenges.js  5 sample challenges
  tests/                  streak.test.js, badges.test.js
  server.js               Express app, mounts routes, serves frontend
  package.json            start / dev / seed / test scripts
  .env.example            MONGO_URI, JWT_SECRET, JWT_EXPIRES_IN, PORT

frontend/
  *.html                  index, login, register, dashboard, challenges,
                          activity, leaderboard, profile
  css/style.css           Styles (sidebar + mobile bottom nav)
  js/                     common.js (API + auth + shell), auth.js,
                          dashboard.js, challenges.js, activity.js,
                          leaderboard.js, profile.js

.github/workflows/ci.yml  Node 20, npm ci, npm test
LICENSE                   MIT
```

## Getting Started

### Prerequisites

- Node.js 20 and npm
- MongoDB running locally, or a MongoDB Atlas cluster

### Local Setup

```sh
cd backend
npm ci
cp .env.example .env   # PowerShell: Copy-Item .env.example .env
```

Edit `.env` — use a long random `JWT_SECRET` and keep the file private (it is git-ignored). The server will not start without `JWT_SECRET`.

| Variable | Example | Notes |
| --- | --- | --- |
| `MONGO_URI` | `mongodb://127.0.0.1:27017/wellness_app` | Local or Atlas URI |
| `JWT_SECRET` | `change-this-to-a-long-random-string` | Required |
| `JWT_EXPIRES_IN` | `7d` | Optional, defaults to `7d` |
| `PORT` | `5000` | Optional, defaults to `5000` |

```sh
npm run seed   # inserts the 5 sample challenges (see below)
npm start      # or: npm run dev  (nodemon)
npm test       # streak + badge unit tests
```

Open http://localhost:5000 — the backend serves the frontend as static files, and the frontend calls the relative API base `/api`, so local development hits your local backend. To point the frontend at a different API, set `window.WELLNESS_API_BASE` before `common.js` loads.

### Seed Data

`npm run seed` clears the `challenges` collection and inserts 5 challenges:

| Challenge | Category | Target | Reward |
| --- | --- | --- | --- |
| 10,000 Steps a Day | Walking | 300,000 steps | 500 pts |
| Hydration Hero | Hydration | 42 litres | 300 pts |
| Mindful Minutes | Meditation | 420 minutes | 400 pts |
| 30-Day Fitness Push | Exercise | 1,350 minutes | 600 pts |
| Weekend Walker | Walking | 20,000 steps | 150 pts |

⚠️ Re-running the seed deletes all challenges. It does **not** clear users' `joinedChallenges`, so re-seeding can orphan progress that points at deleted challenge IDs.

## API Reference

Base URL (local): `http://localhost:5000/api`. All endpoints except register/login/logout require `Authorization: Bearer <token>`.

| Method | Endpoint | Description |
| --- | --- | --- |
| `POST` | `/auth/register` | Register (`name`, `email`, `password` ≥ 6 chars) → user + JWT |
| `POST` | `/auth/login` | Log in (`email`, `password`) → user + JWT |
| `POST` | `/auth/logout` | Stateless logout — client discards the token |
| `GET` | `/challenges` | List active challenges with join status and progress |
| `POST` | `/challenges/join/:id` | Join a challenge |
| `DELETE` | `/challenges/leave/:id` | Leave a joined challenge |
| `POST` | `/activity` | Log activity (`challenge`, `value`, optional `date`) |
| `GET` | `/activity/history?from=&to=&challenge=&page=&limit=` | Own activity history, newest first (default limit 50, max 100) |
| `GET` | `/leaderboard?page=&limit=` | Users ranked by points, paginated (default limit 20, max 100); returns `total`, `page`, `limit`, `currentUserRank` |
| `GET` | `/dashboard` | Points, rank, active/completed challenges, recent activity, streak, badges |
| `GET` | `/profile` | Own profile |
| `PUT` | `/profile` | Update display name |
| `GET` | `/health` | `{ "success": true, "message": "API is running" }` |

Responses use a consistent shape: `{ "success": true, "data": … }` on success and `{ "success": false, "message": … }` on error. Paginated endpoints also return `total`, `page`, and `limit`.

### How Points Work

Points are awarded **only on completion** — logging activity builds progress, but `totalPoints` does not change until `progressValue` reaches `targetValue`. Progress is then capped at 100% and the challenge's `pointsReward` is added once. Further submissions to a completed challenge are saved but add no progress or points.

### Anti-Cheat Rules

`backend/utils/antiCheat.js` flags a submission when any rule fires:

1. **Per-category hard cap** — a single-day value over the cap for that challenge's category:

   | Category | Cap |
   | --- | --- |
   | Walking | 50,000 steps |
   | Hydration | 10 litres |
   | Meditation | 480 minutes |
   | Exercise | 600 minutes |

2. **Spike** — value over 3× the user's recent average for that challenge (last 10 entries).
3. **Rapid repeat** — another submission for the same challenge within 5 minutes (checked against server time, not the user-supplied date).
4. **Same-day duplicate** — an activity for the same challenge already logged on the submitted date's calendar day (YYYY-MM-DD).

Flagged entries are stored with `suspiciousFlag: true` and `suspiciousReasons`, shown as “Flagged” in the UI, and excluded from progress and points. These rules can produce false positives — for example, a genuine first big day after several small ones.

## Known Limitations

1. **No challenge creation / admin role** — challenges can only be added via the seed script or directly in MongoDB. There is no admin-only create-challenge endpoint, and challenges have no start/end dates. This is intentionally deferred: there is no admin role or seed-admin flow yet, so an admin endpoint would be unreachable.
2. **Scaling shortcuts** — the leaderboard still loads all users to rank them (pagination is applied after ranking); the dashboard rank is now computed with a count query, so tied points share a rank.
3. **Security hardening still to do** — `cors()` is fully open, JWTs live in `localStorage` (XSS risk), there is no refresh-token or revocation mechanism, and the server starts even when MongoDB is unavailable, so API calls then fail instead of failing fast at startup.
4. **Other gaps** — no password change / forgot-password flow, no account deletion, and `image.png` (248 KB) in the repo root is not referenced by the README or the app.
5. **Live deployment is down** — the Railway URL returned Railway 404 on 28 Dec 2026 (22:18 IST) for both `/` and `/api/health`. It needs to be redeployed before it can be shared as a live demo.

## Improvements

Next steps, highest impact first:

1. Redeploy on Railway (or another host) and verify `/api/health` returns `{ "success": true }`, then update the Live Demo section above.
2. Add an admin role with a seed-admin flow, then an admin-only challenge-create endpoint with challenge dates.
3. Add pagination / aggregation at the database level for the leaderboard, and a startup check that exits if MongoDB cannot connect.
4. Add tests for `antiCheat` and the controllers, and a linter.
5. Add partial points per activity if you want faster feedback for users, and screenshots / GitHub topics so the repo is discoverable.

## Contributing

This is a personal learning project. Issues and pull requests are welcome — please keep changes small, do not commit `.env`, and run the seed only against a local database.

## License

MIT — see [LICENSE](LICENSE).

## Author

[Vivek Kashyap](https://github.com/vivekaashyap) — 3rd-year B.Tech CSE student, learning MERN.
