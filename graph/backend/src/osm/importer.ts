import * as fs from 'fs';
import * as path from 'path';
import { db } from '../db/connection.js';
import { config } from '../config.js';
import { haversineM } from './geo.js';
import { parseOverpass, type RawPlace, type RawWay, type Tags } from './parse.js';

export const WALK_AB = 1;
export const WALK_BA = 2;
export const DRIVE_AB = 4;
export const DRIVE_BA = 8;

const DRIVE_HIGHWAYS: Record<string, number> = {
  motorway: 80, motorway_link: 50, trunk: 70, trunk_link: 45, primary: 50, primary_link: 35,
  secondary: 40, secondary_link: 30, tertiary: 35, tertiary_link: 25, unclassified: 30,
  residential: 25, living_street: 10, service: 15,
};
const WALK_HIGHWAYS = new Set([
  'trunk', 'trunk_link', 'primary', 'primary_link', 'secondary', 'secondary_link', 'tertiary', 'tertiary_link',
  'unclassified', 'residential', 'living_street', 'service', 'pedestrian', 'footway', 'path', 'steps',
  'cycleway', 'track', 'corridor',
]);

export interface ImportSummary {
  files: string[];
  nodes: number;
  segments: number;
  places: number;
  skippedWays: number;
}

export function listOsmFiles(): string[] {
  if (!fs.existsSync(config.osmDir)) return [];
  return fs
    .readdirSync(config.osmDir)
    .filter(name => name.toLowerCase().endsWith('.json') && !name.startsWith('.'))
    .sort();
}

function parseSpeed(value: string | undefined, fallback: number): number {
  if (!value) return fallback;
  const match = /^(\d+(?:\.\d+)?)\s*(mph)?$/i.exec(value.trim());
  if (!match) return fallback;
  const speed = parseFloat(match[1]) * (match[2] ? 1.609344 : 1);
  return Math.min(110, Math.max(5, speed));
}

function blocked(tags: Tags, mode: 'foot' | 'motor_vehicle'): boolean {
  if (tags[mode] === 'yes' || tags[mode] === 'designated' || tags[mode] === 'permissive') return false;
  if (tags[mode] === 'no' || tags[mode] === 'private') return true;
  return tags.access === 'no' || tags.access === 'private';
}

function oneway(tags: Tags): 'forward' | 'backward' | 'both' {
  const value = tags.oneway;
  if (value === '-1' || value === 'reverse') return 'backward';
  if (value === 'yes' || value === 'true' || value === '1') return 'forward';
  if (value === 'no' || value === 'false' || value === '0') return 'both';
  if (tags.junction === 'roundabout' || tags.junction === 'circular') return 'forward';
  if (tags.highway === 'motorway' || tags.highway === 'motorway_link') return 'forward';
  return 'both';
}

function placeName(tags: Tags): string | null {
  return tags.name || tags['name:en'] || null;
}

function placeKind(tags: Tags): string {
  if (tags.amenity === 'ice_cream') return 'ice_cream';
  return tags.shop || 'food';
}

function placeStreet(tags: Tags): string | null {
  const parts = [tags['addr:housenumber'], tags['addr:street']].filter(Boolean);
  return parts.length > 0 ? parts.join(' ') : null;
}

function placePoint(place: RawPlace, nodes: Map<number, [number, number]>): [number, number] | null {
  if (place.lat !== undefined && place.lng !== undefined) return [place.lat, place.lng];
  const points = (place.wayNodes ?? []).map(id => nodes.get(id)).filter((point): point is [number, number] => Boolean(point));
  if (points.length === 0) return null;
  return [points.reduce((sum, point) => sum + point[0], 0) / points.length, points.reduce((sum, point) => sum + point[1], 0) / points.length];
}

export function importOsmFolder(log: (message: string) => void = console.log): ImportSummary {
  const files = listOsmFiles();
  if (files.length === 0) {
    throw new Error(`no .json files found in ${config.osmDir}`);
  }

  const nodes = new Map<number, [number, number]>();
  const ways = new Map<number, RawWay>();
  const places = new Map<string, RawPlace>();
  const synthetic = new Map<string, number>();

  for (const file of files) {
    const full = path.join(config.osmDir, file);
    log(`reading ${file} (${(fs.statSync(full).size / 1_048_576).toFixed(1)} MB)`);
    let json: unknown;
    try {
      json = JSON.parse(fs.readFileSync(full, 'utf8'));
    } catch (error) {
      throw new Error(`${file}: not valid JSON (${(error as Error).message})`);
    }
    const parsed = parseOverpass(json, file, synthetic);
    for (const [id, point] of parsed.nodes) nodes.set(id, point);
    for (const way of parsed.ways) ways.set(way.id, way);
    for (const place of parsed.places) places.set(`${place.osmType}/${place.osmId}`, place);
    log(`  ${parsed.nodes.size} nodes, ${parsed.ways.length} ways`);
  }

  type Segment = [number, number, number, number, string | null, string, number, number, number];
  const segments: Segment[] = [];
  const usedNodes = new Set<number>();
  let skippedWays = 0;

  for (const way of ways.values()) {
    const highway = way.tags.highway;
    if (!highway || way.tags.area === 'yes') continue;
    const driveSpeed = DRIVE_HIGHWAYS[highway];
    const driveOk = driveSpeed !== undefined && !blocked(way.tags, 'motor_vehicle');
    const walkOk = WALK_HIGHWAYS.has(highway) && !blocked(way.tags, 'foot');
    if (!driveOk && !walkOk) {
      skippedWays += 1;
      continue;
    }

    const direction = oneway(way.tags);
    const speed = parseSpeed(way.tags.maxspeed, driveSpeed ?? 5);
    let flags = 0;
    if (walkOk) flags |= WALK_AB | WALK_BA;
    if (driveOk) {
      if (direction !== 'backward') flags |= DRIVE_AB;
      if (direction !== 'forward') flags |= DRIVE_BA;
    }

    for (let index = 0; index < way.nodes.length - 1; index += 1) {
      const a = way.nodes[index];
      const b = way.nodes[index + 1];
      const pa = nodes.get(a);
      const pb = nodes.get(b);
      if (!pa || !pb || a === b) continue;
      const length = haversineM(pa[0], pa[1], pb[0], pb[1]);
      segments.push([way.id, a, b, length, way.tags.name ?? null, highway, speed, flags, 0]);
      usedNodes.add(a);
      usedNodes.add(b);
    }
  }

  if (segments.length === 0) {
    throw new Error('the files contain no usable roads or paths (ways with a "highway" tag). Export roads as well as shops.');
  }

  const insertNode = db.prepare('INSERT INTO osm_nodes (id, lat, lng) VALUES (?, ?, ?)');
  const insertSegment = db.prepare(
    'INSERT INTO osm_segments (way_id, a, b, length_m, name, highway, speed_kmh, flags) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
  );
  const insertPlace = db.prepare('INSERT OR IGNORE INTO osm_places (osm_type, osm_id, name, kind, brand, street, phone, opening_hours, lat, lng) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)');
  const insertSource = db.prepare('INSERT INTO osm_sources (file, size, mtime_ms, imported_at) VALUES (?, ?, ?, ?)');

  let placeCount = 0;
  db.transaction(() => {
    db.exec('DELETE FROM osm_segments; DELETE FROM osm_nodes; DELETE FROM osm_places; DELETE FROM osm_sources;');
    for (const id of usedNodes) {
      const point = nodes.get(id)!;
      insertNode.run(id, point[0], point[1]);
    }
    for (const segment of segments) insertSegment.run(segment[0], segment[1], segment[2], segment[3], segment[4], segment[5], segment[6], segment[7]);
    for (const place of places.values()) {
      const point = placePoint(place, nodes);
      if (!point) continue;
      const result = insertPlace.run(place.osmType, place.osmId, placeName(place.tags), placeKind(place.tags), place.tags.brand ?? null, placeStreet(place.tags), place.tags.phone ?? place.tags['contact:phone'] ?? null, place.tags.opening_hours ?? null, point[0], point[1]);
      placeCount += result.changes;
    }
    const importedAt = new Date().toISOString();
    for (const file of files) {
      const stat = fs.statSync(path.join(config.osmDir, file));
      insertSource.run(file, stat.size, Math.round(stat.mtimeMs), importedAt);
    }
  })();

  return { files, nodes: usedNodes.size, segments: segments.length, places: placeCount, skippedWays };
}

export function pendingOsmFiles(): string[] {
  const imported = new Map(
    (db.prepare('SELECT file, size, mtime_ms FROM osm_sources').all() as { file: string; size: number; mtime_ms: number }[]).map(row => [row.file, row]),
  );
  return listOsmFiles().filter(file => {
    const known = imported.get(file);
    if (!known) return true;
    const stat = fs.statSync(path.join(config.osmDir, file));
    return known.size !== stat.size || known.mtime_ms !== Math.round(stat.mtimeMs);
  });
}

export function removedOsmFiles(): string[] {
  const present = new Set(listOsmFiles());
  return (db.prepare('SELECT file FROM osm_sources').all() as { file: string }[]).map(row => row.file).filter(file => !present.has(file));
}
