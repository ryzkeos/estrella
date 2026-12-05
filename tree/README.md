# Frost Path

Frozen food pathway system.

## About

Frost Path lets anyone follow a tree of frozen foods from a category down to a single pack, read its product information, and turn the packs they pick into a summary. Registered users can save summaries for future reference. Admins keep the tree and the accounts up to date.

The tree always runs 7 levels deep:

1. All Frozen Foods
2. Category
3. Subcategory
4. Product Type
5. Brand
6. Variant
7. Pack Size (the product)

Roles:

| Role | Can do |
| --- | --- |
| Guest | Browse categories and the tree, read product information, build and read a generated summary |
| User | Everything a guest can do, plus save summaries, reopen them in the explorer, and manage a profile with a photo |
| Admin | Everything a user can do, plus add, edit and delete tree items and products, manage users, and read the activity log |

Main features:

- Four category cards, a pathway diagram (and an outline view on small screens), selected product information with nutrition per 100 g, per serving and per pack.
- A generated summary of the selected products: total price, weight, calories, shelf life, storage, cooking time, allergens and a plain text paragraph.
- Saved summaries that keep a snapshot, so they stay the same when the tree changes.
- Light and dark themes, fully responsive, and nothing loads from the internet.

## Installation

Requirements: Node.js 22 or newer.

```bash
cd tree
npm run install_all
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env.local
npm run seed
npm run dev
```

- Frontend: http://localhost:6055
- Backend API: http://localhost:4055/api
- Other devices on the same network open http://YOUR_LAN_IP:6055. Both servers listen on all interfaces and CORS allows every origin.

## Usage

| Command | What it does |
| --- | --- |
| `npm run seed` | Wipes the database and creates only the admin and the root of the tree |
| `npm run seed:info` | Adds the frozen food catalog (4 categories, 44 products), a demo user and 2 saved summaries |
| `npm run seed:reset` | Wipes the whole database |

Admin: John Ruenz, `admin@local.com`, password `admin777` (change it with `ADMIN_*` in `backend/.env`). Demo user after `seed:info`: `user@local.com`, password `Password123`.

Guests can browse right away. Sign up to save summaries. The admin area is under Admin in the header.

## Credits

- Author: ryzkeos
- Published: 2026-11-30
- Stack: Next, React, TypeScript, Express, SQLite

## Version History

### v0.1 (2026-11-30)

- First release with the 7 level frozen food tree, category cards, pathway diagram, product information, generated and saved summaries, guest, user and admin roles, tree and user management, profile photos, and the seed commands.
