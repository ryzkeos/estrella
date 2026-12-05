# Frost Aisle

Browse frozen foods, check stock and catch expiry dates early.

## About

Frost Aisle is a frozen foods information system. Visitors go from a category to its brands, then to a brand's products, and finally to a product page with its facts, nutrition and batches. Every batch has a lot code, a quantity, a freezer location and an expiry date, and the expiry watch lists what is expired or close to expiry, soonest first. Admins add, edit and delete categories, brands, products and batches with pictures. Users sign up with a name, email and password, can set a profile photo and can browse everything. A stack trail with Back and Forward buttons keeps navigation simple on phones and laptops.

The system is local first. All data lives in a SQLite file on your own machine, nothing is loaded from the internet at runtime (no web fonts, no CDN scripts, no map or image services) and the session secret is created on the first run if you do not set one. It works with no internet at all and on a local network, so another device in the same shop can open the same address.

The look is a cold aisle at night, with a deep navy background, an ice blue accent, a falling snow canvas on the cover and a frost texture behind the pages. Expiry states always show a text label next to the color: Fresh, Expiring (30 days or less) and Expired.

The browse path goes from Categories to a category with its brands and its expiry watch, then to a brand with its products, then to a product. The search box covers categories, brands and products. Prices are in Philippine pesos, nutrition is per 100 g and storage is at minus 18 degrees by default.

The database starts empty. In the backend folder, `npm run seed` creates the admin account (admin@local.com, admin777, John Ruenz by default), `npm run seed:info` loads the sample data and `npm run seed:reset` deletes everything. The sample data has five categories, nine brands, twenty-two products and about sixty batches. The brands and products are made up, and the expiry dates are set relative to the day you seed, so some batches are already expired or close to expiry.

The backend listens on 0.0.0.0:4054 and the frontend on 0.0.0.0:6054, and the frontend proxies the api and the uploads to the backend. Private network origins are allowed by default and can be turned off in production. Uploaded pictures are saved beside the database and only images uploaded through the app are accepted.

## Installation

```bash
cd stack/backend
npm install
cp .env.example .env
npm run seed
npm run seed:info
npm run dev
```

In a second terminal:

```bash
cd stack/frontend
npm install
npm run dev
```

## Usage

- Open http://localhost:6054 and press Start.
- Log in as the admin to see the add, edit and delete buttons. Sign up to create a user account.
- Open Expiry Watch in the header and pick 7, 30 or 90 days, or one category.
- `SESSION_SECRET` is optional. When it is empty the backend creates one in `backend/data/session_secret`.
- The database and the uploads are in `backend/data`.

## Credits

- Author: ryzkeos
- Published: December 1, 2026
- Built with: React, TypeScript, Vite, Node.js, SQLite

## Version history

### v0.1 (2026-12-01)

- Added categories, brands, products and batches with the expiry watch.
- Added admin and user accounts, profile photos and search.
- Made it local first: no external resources, an automatic session secret and a local SQLite file.
- Added the frost look with the snow canvas and the stack trail.
