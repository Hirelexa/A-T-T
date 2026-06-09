# Backend (Express + MongoDB)

This folder contains a minimal Express backend for authentication using MongoDB (Mongoose), JWT cookies, and bcrypt password hashing.

Quick start

1. Start local MongoDB (Docker):

```bash
docker run --name ff-mongo -p 27017:27017 -d mongo:6
```

2. Install dependencies and start server:

```bash
cd backend
npm install
npm run dev
```

3. Copy `.env.example` to `.env` and adjust `JWT_SECRET` if needed.

API Endpoints

- `POST /api/signup` - body `{ name, email, password }` — creates user, sets cookie
- `POST /api/signin` - body `{ email, password }` — verifies and sets cookie
- `GET /api/me` - requires auth cookie, returns `{ user }`
- `POST /api/logout` - clears cookie

Integration notes

- The frontend must call these endpoints with `fetch(..., { credentials: 'include' })` to send/receive cookies.
- In production set `FRONTEND_ORIGIN` and `JWT_SECRET` and serve over HTTPS (set cookie `secure` true).
