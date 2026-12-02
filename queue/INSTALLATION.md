# Installation

Needs Node.js 22 or newer.

## Backend

```bash
cd backend
npm install
cp .env.example .env
npm run seed
npm run dev
```

The backend runs on port 4011 and creates `backend/data/queue_teller.sqlite` on the first start.

`npm run seed` creates the admin John Ruenz with the email `admin@local.com` and the password `admin777`, and the six default services. Change them with `SEED_ADMIN_NAME`, `SEED_ADMIN_EMAIL` and `SEED_ADMIN_PASSWORD` in `.env`.

`npm run seed:info` loads mockup data: four counters, four tellers, a live line for today and six days of history. The teller accounts are `teller1@sample.local` to `teller4@sample.local` with the password `Sample1234`. It replaces all counters and tickets, so use it on a demo database only.

`npm run seed:reset` wipes the whole database. Run `npm run seed` after it.

## Frontend

```bash
cd frontend
npm install
cp .env.example .env
npm run dev
```

The frontend runs on port 6011 and proxies `/api` to the backend. Set `BACKEND_URL` in `.env` if the backend runs somewhere else.

## First run

1. Open http://localhost:6011 and log in as the admin from Staff Login.
2. Check the services, then create counters and pick the transactions each one handles.
3. Create teller accounts in Users and assign each teller to a counter.
4. Tellers log in and open their counter. Customers use Get a Number with no account.

Another device on the same network opens `http://<computer address>:6011`.

## Production

```bash
npm run build
npm start
```

Run both commands in `backend` and in `frontend`, and serve the frontend over HTTPS.
