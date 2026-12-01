import { config } from '../config.js';
import { db } from '../db/connection.js';
import { importOsmFolder, listOsmFiles, pendingOsmFiles, removedOsmFiles } from '../osm/importer.js';
import { seed_accounts, seed_categories } from './accounts.js';
import { seed_reviews_and_favorites, sync_stores_from_osm } from './stores_from_osm.js';

async function main() {
  const accounts = await seed_accounts();
  console.log(accounts.admin ? `Admin created: ${config.seedAdmin.email}` : `Admin ready: ${config.seedAdmin.email}`);
  console.log(`Categories ready: ${seed_categories()}`);

  const files = listOsmFiles();
  const imported = (db.prepare('SELECT COUNT(*) AS total FROM osm_sources').get() as { total: number }).total;
  if (files.length === 0) {
    console.log(`Map data: no .json files in ${config.osmDir}. Add OSM JSON files there and run npm run seed:info again.`);
  } else if (imported > 0 && pendingOsmFiles().length === 0 && removedOsmFiles().length === 0) {
    console.log(`Map data: already imported (${files.length} file${files.length === 1 ? '' : 's'}), nothing changed.`);
  } else {
    const summary = importOsmFolder(message => console.log(`Map data: ${message}`));
    console.log(`Map data imported: ${summary.nodes} nodes, ${summary.segments} road segments, ${summary.places} food places.`);
  }

  const stores = sync_stores_from_osm();
  console.log(`Stores: ${stores.created} added from map data, ${stores.total} in total.`);
  const reviews = seed_reviews_and_favorites();
  if (reviews > 0) console.log(`Reviews: ${reviews} demo reviews added.`);

  console.log('\nLogins');
  console.log(`  admin  ${config.seedAdmin.email} / ${config.seedAdmin.password}`);
  console.log(`  buyer  ${config.seedBuyer.email} / ${config.seedBuyer.password}`);
}

main().catch(error => {
  console.error(`Seed failed: ${(error as Error).message}`);
  process.exit(1);
});
