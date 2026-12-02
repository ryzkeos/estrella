# Installation

Requirements: node 20 or newer and npm.

## Backend

```
cd backend
npm install
cp .env.example .env
```

Open `.env` and set `JWT_SECRET` to a random string of at least 32 characters.

Add your OpenStreetMap JSON files to `backend/osm/` (see `backend/osm/README.md`), then:

```
npm run seed:info
npm run dev
```

The api runs on http://localhost:4031.

## Frontend

```
cd frontend
npm install
npm run dev
```

The app runs on http://localhost:6031 and proxies `/api` and `/uploads` to the backend.

## Useful commands

- `npm run seed:info` imports new or changed map files and adds missing stores.
- `npm run seed:reset` clears stores, products, reviews, favorites and map data. Accounts and categories are kept.
- `npm run build` in `frontend/` builds the production bundle.
