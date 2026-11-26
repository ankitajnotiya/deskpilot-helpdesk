# DeskPilot — Support Ticket Management System

A mini helpdesk where **users** raise support tickets and **admins** manage and resolve them.
Built for the Full Stack Developer technical assignment.

**Stack:** Node.js · Express · PostgreSQL (raw `pg`) · JWT · Zod · Next.js 14 (App Router) · Tailwind · Framer Motion

## Features
- Register / login with JWT (bcrypt-hashed passwords), roles `user` and `admin`
- Users: create, view, edit and delete their own tickets (edit/delete only while `open`), comment, track status
- Admins: see all tickets, filter by status / priority / category / user, change status and priority, reply to any ticket
- Event-driven workflow (activity log + in-app notifications)
- Search, sorting, pagination, dashboard statistics (bonus)
- Docker support (bonus), Postman collection (bonus)

## Project structure
```
backend/
  src/
    config/db.js            pg pool
    db/schema.sql           tables + indexes (migrate.js runs it, seed.js adds demo users)
    middleware/             auth (JWT + roles), validate (Zod), error handler
    routes/index.js         all REST routes
    controllers/            auth, tickets (+comments), misc (stats/activity/notifications)
    events/bus.js           EventEmitter + event names
    events/handlers.js      reactions: activity log + notifications
    utils/                  Zod schemas, ApiError, asyncHandler
frontend/                   Next.js app (landing, login, register, dashboard, tickets, new ticket, ticket detail, updates)
docker-compose.yml          Postgres + API
DeskPilot.postman_collection.json
```

## Setup (local)
Prerequisites: Node 18+, PostgreSQL 14+.

```bash
# 1. Backend
cd backend
cp .env.example .env          # set DATABASE_URL and JWT_SECRET
npm install
npm run migrate               # creates tables
npm run seed                  # demo accounts
npm run dev                   # http://localhost:5000

# 2. Frontend (new terminal)
cd frontend
cp .env.example .env.local    # NEXT_PUBLIC_API_URL=http://localhost:5000/api
npm install
npm run dev                   # http://localhost:3000
```

Demo accounts (from `npm run seed`):

| Role  | Email                 | Password   |
|-------|-----------------------|------------|
| Admin | admin@deskpilot.dev   | Admin@123  |
| User  | user@deskpilot.dev    | User@123   |

**Docker (API + DB):** `docker compose up --build`, then run `docker compose exec api node src/db/seed.js`.

## API summary
Base URL `/api`. Protected routes need `Authorization: Bearer <token>`. Full examples: import `DeskPilot.postman_collection.json`.

| Method | Route | Access | Notes |
|---|---|---|---|
| POST | /auth/register | public | always creates a `user` |
| POST | /auth/login | public | returns `{ user, token }` |
| GET | /auth/me | any | current user |
| GET | /tickets | any | users: own only. Query: `status, priority, category, search, userId (admin), sort, order, page, limit` |
| POST | /tickets | any | title, description, category, priority |
| GET | /tickets/:id | owner/admin | ticket + comments + activity |
| PATCH | /tickets/:id | owner/admin | owner: content fields while `open`; admin: `status`, `priority` |
| DELETE | /tickets/:id | owner (open) / admin | |
| POST | /tickets/:id/comments | owner/admin | blocked on closed tickets |
| GET | /stats | any | counts by status/priority + last 7 days (scoped to role) |
| GET | /activity | any | admin: everything; user: related to own tickets |
| GET | /notifications, PATCH /notifications/read-all | any | |
| GET | /admin/users | admin | for the admin user filter |

Errors are consistent: `{ "message": "...", "details": [{ "field", "message" }] }` with proper status codes (400, 401, 403, 404, 409).

## Database design
```
users(id, name, email UNIQUE, password_hash, role[user|admin], created_at)
tickets(id, title, description, category, priority, status, user_id→users, created_at, updated_at, resolved_at)
comments(id, ticket_id→tickets, user_id→users, body, created_at)
activity_logs(id, ticket_id→tickets SET NULL, actor_id→users SET NULL, event_type, message, meta JSONB, created_at)
notifications(id, user_id→users, ticket_id→tickets, message, is_read, created_at)
```
- `users 1—N tickets`, `tickets 1—N comments`, each comment belongs to its author (user or admin).
- Enumerations (`status`, `priority`, `category`, `role`) use `CHECK` constraints, so bad data is rejected by the DB itself.
- Indexes on `tickets(user_id | status | priority)`, `comments(ticket_id)`, `notifications(user_id, is_read)` for the common filters.
- `activity_logs.ticket_id` is `SET NULL` on delete so the audit trail survives ticket deletion (the title is kept in `meta`).
- `resolved_at` is set when status becomes `resolved` and cleared if the ticket is reopened.

## Event handling
Controllers finish their DB write, then call `emit(EVENT, { ticket, actor, meta })`. Handlers in `events/handlers.js` run asynchronously, so a failing handler can never break the API response.

| Event | Triggered by | Actions |
|---|---|---|
| `ticket.created` | user creates ticket | log entry, notify all admins |
| `ticket.updated` | content/priority changed | log entry, notify the other party |
| `ticket.status_changed` | admin changes status | log entry, notify ticket owner |
| `comment.added` | user or admin comments | log entry, notify the other party |
| `ticket.resolved` | status → resolved | log entry, notify ticket owner |
| `ticket.deleted` | ticket removed | log entry (survives deletion) |

The actor never gets notified about their own action.

## Security & implementation decisions
- **No self-service admin:** `/auth/register` hard-codes role `user`; admins come from the seed script/DB, which prevents privilege escalation.
- **Authorization at the data layer:** every ticket lookup checks ownership; other users' tickets return **404**, not 403, so ids can't be probed.
- **Fresh user on every request:** the JWT only carries the id; role is re-read from the DB, so role changes/deletions apply immediately.
- **Validation:** Zod on all inputs (unknown fields stripped). SQL is fully parameterised; sort columns are whitelisted.
- **Hardening:** helmet, CORS allow-list, 50kb body limit, rate limit on login/register.
- **Role-specific updates:** users can only change content and only while a ticket is `open`; admins can only change workflow fields (status/priority).
- **Why raw `pg`:** the schema is small and explicit SQL keeps the queries easy to explain and review.
- **Why in-process EventEmitter:** simplest correct option for this scope; the handler boundary means it can be swapped for a queue (BullMQ/RabbitMQ) without touching controllers.
- Token is stored in `localStorage` for simplicity; an httpOnly cookie would be the next hardening step.

## Deployment
- **Database:** Neon / Supabase / Render Postgres → set `DATABASE_URL` and `DB_SSL=true`.
- **API:** Render / Railway (root `backend`, start `npm run migrate && npm start`). Env: `DATABASE_URL`, `JWT_SECRET`, `CLIENT_URL` (the frontend URL), `DB_SSL`.
- **Frontend:** Vercel (root `frontend`). Env: `NEXT_PUBLIC_API_URL=https://<api-host>/api`.
- Run `npm run seed` once against the production DB to create the admin account, then change its password.

