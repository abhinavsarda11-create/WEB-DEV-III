# Paisa - Personal Finance & Expense Management System

A MERN app to record income and expenses, set monthly budgets and understand spending.

## Features
- Signup, login, logout (JWT + bcrypt), role-based access (user / admin)
- Add, edit, delete transactions; filter by type, category, date range, note search
- Dashboard: balance hero, savings rate, change vs last month, top category, daily average, category donut, 6-month chart, recent activity
- Monthly budgets per category
- **Extra 1:** Budget alerts at 80% and 100% (dashboard banner + progress bars)
- **Extra 2:** CSV export of the filtered history
- **Extra 3:** Savings goals with deadline, "save X a month" hint, add or take out money
- **Extra 4:** One-click sample data (3 months of transactions, budgets and goals) that can be removed again
- Light and dark mode, responsive layout
- Admin page (admin role only), validation on frontend and backend

## Tech stack
React (Vite), Recharts, Node.js, Express, MongoDB (Mongoose), JWT

## Setup
1. `cd backend && npm install && cp .env.example .env` and fill in `MONGO_URI`, `JWT_SECRET`, `ADMIN_EMAIL`
2. `npm run dev` (API on http://localhost:5000)
3. `cd ../frontend && npm install && cp .env.example .env`
4. `npm run dev` (app on http://localhost:5173)

The account registered with `ADMIN_EMAIL` becomes the admin.

## API
| Method | Endpoint | Notes |
|---|---|---|
| POST | /api/auth/register, /api/auth/login | public |
| GET | /api/auth/me | auth |
| GET/POST | /api/transactions | list (filters) / create |
| PUT/DELETE | /api/transactions/:id | owner only |
| GET | /api/transactions/summary?month=YYYY-MM | analytics |
| GET | /api/transactions/export | CSV |
| GET/POST | /api/budgets | list with spent + status / create or update |
| DELETE | /api/budgets/:id | owner only |
| GET | /api/admin/stats | admin only |

## Deployment (one Vercel project for frontend + backend)
1. Push the repo to GitHub. Atlas: Network Access allow 0.0.0.0/0.
2. Vercel: Add New Project, import the repo, keep Root Directory as the repo root and Framework Preset "Other".
3. Env vars: `MONGO_URI`, `JWT_SECRET`, `ADMIN_EMAIL`. No CORS or API URL setup is needed because the site and `/api` share one domain.
4. Deploy. Check `https://<project>.vercel.app/api/health`.
