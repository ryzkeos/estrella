import { db } from '../db/connection.js';

db.exec(`
  DELETE FROM favorites; DELETE FROM reviews; DELETE FROM products; DELETE FROM stores;
  DELETE FROM osm_segments; DELETE FROM osm_nodes; DELETE FROM osm_places; DELETE FROM osm_sources;
`);
console.log('Stores, products, reviews, favorites and map data cleared. Accounts and categories were kept. Run npm run seed:info to rebuild.');
