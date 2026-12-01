import { v4 as uuidv4 } from 'uuid';
import { config } from '../config.js';
import { db } from '../db/connection.js';
import { hashPassword } from '../utils/password.js';
import { CATEGORIES } from './catalog.js';

export async function seed_accounts() {
  const insert = db.prepare('INSERT INTO users (id, email, password_hash, name, role) VALUES (?, ?, ?, ?, ?)');
  const ensure = async (email: string, password: string, name: string, role: string) => {
    const exists = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
    if (exists) return false;
    insert.run(uuidv4(), email, await hashPassword(password), name, role);
    return true;
  };
  const admin = await ensure(config.seedAdmin.email, config.seedAdmin.password, config.seedAdmin.name, 'admin');
  const buyer = await ensure(config.seedBuyer.email, config.seedBuyer.password, config.seedBuyer.name, 'buyer');
  return { admin, buyer };
}

export function seed_categories() {
  const insert = db.prepare('INSERT OR IGNORE INTO categories (id, slug, name, icon, sort_order) VALUES (?, ?, ?, ?, ?)');
  db.transaction(() => {
    CATEGORIES.forEach((category, index) => insert.run(`cat_${category.slug}`, category.slug, category.name, category.icon, index));
  })();
  return CATEGORIES.length;
}
