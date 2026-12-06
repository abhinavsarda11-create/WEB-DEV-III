# Paisa - Personal Finance & Expense Management System

A MERN app to record income and expenses, set monthly budgets and understand spending.

## Features
- Signup, login, logout (JWT + bcrypt), role-based access (user / admin)
- Add, edit, delete transactions; filter by type, category, date range, note search
- Dashboard with monthly totals, spending-by-category pie chart and 6-month income vs expense chart
- Monthly budgets per category
- **Extra 1:** Budget alerts - warning at 80% and "over budget" at 100% (dashboard banner + progress bars)
- **Extra 2:** Export the filtered transaction history as CSV
- Admin page (admin role only) with user and transaction counts
- Validation on both frontend and backend (express-validator)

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

## Deployment (all on Vercel + MongoDB Atlas)
1. Atlas: Network Access allow 0.0.0.0/0, copy the connection string.
2. Backend: import the repo in Vercel, Root Directory `backend`. Env vars: `MONGO_URI`, `JWT_SECRET`, `ADMIN_EMAIL`, `CLIENT_URL` (add after step 3).
3. Frontend: new Vercel project, Root Directory `frontend`, Framework Vite, env `VITE_API_URL=https://<backend>.vercel.app/api`.
4. Set `CLIENT_URL` on the backend to the frontend URL and redeploy the backend.
