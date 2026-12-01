import { readdirSync, rmSync } from 'node:fs';
import path from 'node:path';
import { config } from './config.js';
import { close_database, db } from './database.js';
import { uploads_dir } from './paths.js';
import { seed_sample_data } from './seed_data.js';
import { ensure_admin } from './users.js';

const mode = process.argv[2];
const is_forced = process.argv.includes('--force');

function refuse_in_production(): void {
  if (config.is_production && !is_forced) {
    console.error('refused in production. add --force to continue.');
    process.exit(1);
  }
}

async function seed_admin(): Promise<void> {
  await ensure_admin();
  console.log('admin account is ready');
  console.log(`  email:    ${config.admin_email}`);
  console.log(`  password: ${config.admin_password}`);
}

function seed_info(): void {
  const summary = seed_sample_data();
  if (!summary) {
    console.log('the database already has categories. run npm run seed:reset first to start over.');
    return;
  }
  console.log('sample information added');
  console.log(`  categories: ${summary.categories}`);
  console.log(`  brands:     ${summary.brands}`);
  console.log(`  products:   ${summary.products}`);
  console.log(`  batches:    ${summary.batches}`);
  console.log('brands, products and stock levels are made up. expiry dates are set relative to today.');
}

function reset_all(): void {
  refuse_in_production();
  db.exec('DELETE FROM batches; DELETE FROM products; DELETE FROM brands; DELETE FROM categories; DELETE FROM users;');
  try {
    for (const name of readdirSync(uploads_dir)) rmSync(path.join(uploads_dir, name), { force: true });
  } catch {}
  console.log('all data deleted: categories, brands, products, batches, users and uploaded files');
  console.log('run npm run seed to create the admin account again');
}

try {
  if (mode === 'admin') await seed_admin();
  else if (mode === 'info') seed_info();
  else if (mode === 'reset') reset_all();
  else {
    console.error('usage: seed.ts admin | info | reset');
    process.exitCode = 1;
  }
} finally {
  close_database();
}
