# Cold Route

Find frozen food stores by the road you will actually take.

## About

Cold Route helps buyers find frozen food stores near them. Most store finders sort by straight line distance. Cold Route builds a road network from OpenStreetMap and ranks every store by the real distance and travel time along drivable or walkable roads, so the "nearest" store is the one you can reach fastest.

Buyers can:

- See every store when nothing is filtered, then narrow by food category, store type, dietary needs (halal, vegan, vegetarian, gluten free, dairy free), open now, delivery, pickup, cold chain, in stock, rating, price level and distance limit.
- Search for a product like shrimp or ice cream and see which stores carry it, with prices and stock.
- Sort by nearest by road, fastest to reach, top rated, most reviewed, lowest price, open first or name.
- Set a start point with their location or a map click, then see turn by turn directions drawn on the map.
- Save stores, read and write reviews, and manage a profile with a photo.

Admins can manage stores (details, hours, location, cover image), products and stock, food categories, users and reviews, and import new map data.

## Installation

See [INSTALLATION.md](../docs/graph/INSTALLATION.md).

## Usage

1. Add OpenStreetMap JSON files to `backend/osm/` (queries are in `backend/osm/README.md`).
2. Run `npm run seed:info` in `backend/`. It imports roads and shops, creates the accounts and food categories, then builds a store with products and hours from every shop found.
3. Start the backend and frontend, open http://localhost:6051 and click the map or "Use my location".

Demo logins after seeding:

| Role | Email | Password |
| --- | --- | --- |
| Admin | admin@local.com | admin777 |
| Buyer | buyer@coldroute.com | Password123 |

Stores come only from the imported map data. Products, hours and reviews created by the seed are sample data you can edit or replace in the admin pages.

## Structure

```
cold_route-v0.1/
  backend/   express, sqlite, road graph (a star routing)
  frontend/  react, typescript, vite, leaflet
```

## Credits

Author: ryzkeos
Published: December 2026
Map data: OpenStreetMap contributors

## Version history

- v0.1: first working release with buyer finder, road based ranking and routing, store pages, reviews, saved stores and the admin area.
