import { Router, Response } from 'express';
import { z } from 'zod';
import { db } from '../db/connection.js';
import { AppError } from '../middleware/errorHandler.js';
import { validateQuery } from '../middleware/validation.js';
import { listOsmFiles, pendingOsmFiles } from '../osm/importer.js';
import { haversineM } from '../osm/geo.js';
import { buildSteps } from '../osm/instructions.js';
import { getRoadGraph, shortestPath, snapToRoad, WALK_SPEED_MS } from '../osm/roadGraph.js';
import type { StoreRow } from '../lib/stores.js';

const router = Router();
const MAX_SNAP_M = 1000;

const lat = z.coerce.number().min(-90).max(90);
const lng = z.coerce.number().min(-180).max(180);

export function osm_status() {
  const graph = getRoadGraph();
  const sources = db.prepare('SELECT file, imported_at FROM osm_sources ORDER BY file').all() as { file: string; imported_at: string }[];
  const places = (db.prepare('SELECT COUNT(*) AS total FROM osm_places').get() as { total: number }).total;
  return {
    ready: Boolean(graph),
    nodes: graph?.nodes ?? 0,
    segments: graph?.segments ?? 0,
    places,
    bbox: graph?.bbox ?? null,
    files: sources.map(source => ({ file: source.file, importedAt: source.imported_at })),
    pendingFiles: pendingOsmFiles(),
    folderFiles: listOsmFiles(),
  };
}

router.get('/status', (_req, res) => {
  res.json(osm_status());
});

const snap_schema = z.object({ lat, lng, mode: z.enum(['walk', 'drive']).default('drive') });

router.get('/snap', validateQuery(snap_schema), (req, res: Response) => {
  const graph = getRoadGraph();
  if (!graph) throw new AppError('OSM_NOT_READY', 'No map data has been imported yet', 503);
  const q = req.query as unknown as z.infer<typeof snap_schema>;
  const snap = snapToRoad(graph, q.mode, q.lat, q.lng, MAX_SNAP_M);
  if (!snap) return res.json({ covered: false });
  res.json({ covered: true, snap: { lat: snap.lat, lng: snap.lng, distanceM: Math.round(snap.distanceM), streetName: snap.streetName } });
});

const route_schema = z.object({
  store_id: z.string().min(1),
  from_lat: lat,
  from_lng: lng,
  mode: z.enum(['walk', 'drive']).default('drive'),
  optimize: z.enum(['distance', 'time']).default('distance'),
});

router.get('/route', validateQuery(route_schema), (req, res) => {
  const graph = getRoadGraph();
  if (!graph) throw new AppError('OSM_NOT_READY', 'No map data has been imported yet', 503);
  const q = req.query as unknown as z.infer<typeof route_schema>;
  const store = db.prepare('SELECT * FROM stores WHERE id = ? AND is_active = 1').get(q.store_id) as StoreRow | undefined;
  if (!store) throw new AppError('STORE_NOT_FOUND', 'Store not found', 404);

  const start = snapToRoad(graph, q.mode, q.from_lat, q.from_lng, MAX_SNAP_M);
  if (!start) throw new AppError('OUT_OF_COVERAGE', 'Your start point is too far from any mapped road', 422);
  const end = snapToRoad(graph, q.mode, store.lat, store.lng, MAX_SNAP_M);
  if (!end) throw new AppError('OUT_OF_COVERAGE', 'This store is too far from any mapped road', 422);

  const path = shortestPath(graph, q.mode, q.optimize, start.node, end.node);
  if (!path) throw new AppError('NO_ROUTE', `No ${q.mode === 'walk' ? 'walking' : 'driving'} route connects these two points`, 404);

  const offset = start.distanceM + end.distanceM;
  res.json({
    mode: q.mode,
    optimize: q.optimize,
    distanceM: Math.round(path.distanceM + offset),
    durationS: Math.round(path.durationS + offset / WALK_SPEED_MS),
    roadDistanceM: Math.round(path.distanceM),
    straightM: Math.round(haversineM(q.from_lat, q.from_lng, store.lat, store.lng)),
    start: { lat: q.from_lat, lng: q.from_lng, snapLat: start.lat, snapLng: start.lng, offsetM: Math.round(start.distanceM) },
    end: { lat: store.lat, lng: store.lng, snapLat: end.lat, snapLng: end.lng, offsetM: Math.round(end.distanceM), name: store.name },
    geometry: path.nodes.map(node => [graph.lat[node], graph.lng[node]] as [number, number]),
    steps: buildSteps(graph, q.mode, path.nodes, path.edges, store.name),
  });
});

export default router;
