import { db } from '../db/connection.js';
import { bearingDeg, haversineM } from './geo.js';
import { DRIVE_AB, DRIVE_BA, WALK_AB, WALK_BA } from './importer.js';

export type Mode = 'walk' | 'drive';
export type Optimize = 'distance' | 'time';

export const WALK_SPEED_MS = 4.8 / 3.6;
const MAX_DRIVE_SPEED_MS = 110 / 3.6;
const CELL_DEG = 0.002;

export interface ModeGraph {
  mode: Mode;
  offsets: Int32Array;
  from: Int32Array;
  to: Int32Array;
  len: Float64Array;
  time: Float64Array;
  name: Int32Array;
  hw: Int32Array;
  usable: Uint8Array;
  grid: Map<number, number[]>;
  edgeCount: number;
  nodeCount: number;
}

export interface RoadGraph {
  version: string;
  lat: Float64Array;
  lng: Float64Array;
  names: string[];
  highways: string[];
  modes: Record<Mode, ModeGraph>;
  bbox: { south: number; west: number; north: number; east: number };
  nodes: number;
  segments: number;
}

const cellKey = (cy: number, cx: number) => (cy + 40000) * 200000 + (cx + 80000);
const cellOf = (value: number) => Math.floor(value / CELL_DEG);

function buildMode(
  mode: Mode,
  nodeCount: number,
  segs: { a: number; b: number; len: number; speed: number; flags: number; name: number; hw: number }[],
  lat: Float64Array,
  lng: Float64Array,
): ModeGraph {
  const ab = mode === 'walk' ? WALK_AB : DRIVE_AB;
  const ba = mode === 'walk' ? WALK_BA : DRIVE_BA;

  const eFrom: number[] = [];
  const eTo: number[] = [];
  const eLen: number[] = [];
  const eTime: number[] = [];
  const eName: number[] = [];
  const eHw: number[] = [];
  const push = (from: number, to: number, seg: (typeof segs)[number]) => {
    const speedMs = mode === 'walk' ? WALK_SPEED_MS : seg.speed / 3.6;
    eFrom.push(from);
    eTo.push(to);
    eLen.push(seg.len);
    eTime.push(seg.len / speedMs);
    eName.push(seg.name);
    eHw.push(seg.hw);
  };
  for (const seg of segs) {
    if (seg.flags & ab) push(seg.a, seg.b, seg);
    if (seg.flags & ba) push(seg.b, seg.a, seg);
  }

  const edgeCount = eFrom.length;
  const offsets = new Int32Array(nodeCount + 1);
  for (let i = 0; i < edgeCount; i += 1) offsets[eFrom[i] + 1] += 1;
  for (let i = 0; i < nodeCount; i += 1) offsets[i + 1] += offsets[i];

  const cursor = offsets.slice(0, nodeCount);
  const from = new Int32Array(edgeCount);
  const to = new Int32Array(edgeCount);
  const len = new Float64Array(edgeCount);
  const time = new Float64Array(edgeCount);
  const name = new Int32Array(edgeCount);
  const hw = new Int32Array(edgeCount);
  for (let i = 0; i < edgeCount; i += 1) {
    const slot = cursor[eFrom[i]]++;
    from[slot] = eFrom[i];
    to[slot] = eTo[i];
    len[slot] = eLen[i];
    time[slot] = eTime[i];
    name[slot] = eName[i];
    hw[slot] = eHw[i];
  }

  const parent = new Int32Array(nodeCount).map((_, i) => i);
  const find = (x: number): number => {
    while (parent[x] !== x) {
      parent[x] = parent[parent[x]];
      x = parent[x];
    }
    return x;
  };
  for (let i = 0; i < edgeCount; i += 1) {
    const ra = find(from[i]);
    const rb = find(to[i]);
    if (ra !== rb) parent[ra] = rb;
  }
  const size = new Map<number, number>();
  for (let node = 0; node < nodeCount; node += 1) {
    if (offsets[node + 1] === offsets[node]) continue;
    const root = find(node);
    size.set(root, (size.get(root) ?? 0) + 1);
  }
  let mainRoot = -1;
  let mainSize = 0;
  for (const [root, count] of size) {
    if (count > mainSize) {
      mainRoot = root;
      mainSize = count;
    }
  }

  const usable = new Uint8Array(nodeCount);
  const grid = new Map<number, number[]>();
  for (let node = 0; node < nodeCount; node += 1) {
    if (offsets[node + 1] === offsets[node] || find(node) !== mainRoot) continue;
    usable[node] = 1;
    const key = cellKey(cellOf(lat[node]), cellOf(lng[node]));
    const bucket = grid.get(key);
    if (bucket) bucket.push(node);
    else grid.set(key, [node]);
  }

  return { mode, offsets, from, to, len, time, name, hw, usable, grid, edgeCount, nodeCount: mainSize };
}

export function loadRoadGraph(): RoadGraph | null {
  const nodeRows = db.prepare('SELECT id, lat, lng FROM osm_nodes').all() as { id: number; lat: number; lng: number }[];
  if (nodeRows.length === 0) return null;

  const lat = new Float64Array(nodeRows.length);
  const lng = new Float64Array(nodeRows.length);
  const index = new Map<number, number>();
  let south = Infinity;
  let north = -Infinity;
  let west = Infinity;
  let east = -Infinity;
  nodeRows.forEach((row, i) => {
    lat[i] = row.lat;
    lng[i] = row.lng;
    index.set(row.id, i);
    south = Math.min(south, row.lat);
    north = Math.max(north, row.lat);
    west = Math.min(west, row.lng);
    east = Math.max(east, row.lng);
  });

  const names = [''];
  const highways: string[] = [];
  const nameIndex = new Map<string, number>([['', 0]]);
  const hwIndex = new Map<string, number>();
  const intern = (list: string[], map: Map<string, number>, value: string) => {
    let i = map.get(value);
    if (i === undefined) {
      i = list.length;
      list.push(value);
      map.set(value, i);
    }
    return i;
  };

  const rows = db.prepare('SELECT a, b, length_m, name, highway, speed_kmh, flags FROM osm_segments').all() as {
    a: number; b: number; length_m: number; name: string | null; highway: string; speed_kmh: number; flags: number;
  }[];
  const segs = [];
  for (const row of rows) {
    const a = index.get(row.a);
    const b = index.get(row.b);
    if (a === undefined || b === undefined) continue;
    segs.push({
      a, b, len: row.length_m, speed: row.speed_kmh, flags: row.flags,
      name: intern(names, nameIndex, row.name ?? ''),
      hw: intern(highways, hwIndex, row.highway),
    });
  }

  const version = (db.prepare('SELECT COALESCE(MAX(imported_at), \'\') AS v FROM osm_sources').get() as { v: string }).v;
  return {
    version, lat, lng, names, highways,
    modes: { walk: buildMode('walk', nodeRows.length, segs, lat, lng), drive: buildMode('drive', nodeRows.length, segs, lat, lng) },
    bbox: { south, west, north, east },
    nodes: nodeRows.length,
    segments: segs.length,
  };
}

let cached: RoadGraph | null = null;
let cachedVersion: string | null = null;

export function getRoadGraph(): RoadGraph | null {
  const version = (db.prepare('SELECT COALESCE(MAX(imported_at), \'\') AS v FROM osm_sources').get() as { v: string }).v;
  if (cachedVersion !== version) {
    cached = version === '' ? null : loadRoadGraph();
    cachedVersion = version;
  }
  return cached;
}

export interface Snap {
  node: number;
  lat: number;
  lng: number;
  distanceM: number;
  streetName: string;
}

export function snapToRoad(graph: RoadGraph, mode: Mode, lat: number, lng: number, maxM = 1500): Snap | null {
  const mg = graph.modes[mode];
  const cy = cellOf(lat);
  const cx = cellOf(lng);
  const cellM = 111320 * CELL_DEG * Math.max(0.2, Math.cos((lat * Math.PI) / 180));
  const maxRing = Math.ceil(maxM / cellM) + 1;
  let best = -1;
  let bestM = Infinity;

  for (let ring = 0; ring <= maxRing; ring += 1) {
    if (best >= 0 && bestM <= (ring - 1) * cellM) break;
    for (let dy = -ring; dy <= ring; dy += 1) {
      for (let dx = -ring; dx <= ring; dx += 1) {
        if (Math.max(Math.abs(dy), Math.abs(dx)) !== ring) continue;
        const bucket = mg.grid.get(cellKey(cy + dy, cx + dx));
        if (!bucket) continue;
        for (const node of bucket) {
          const d = haversineM(lat, lng, graph.lat[node], graph.lng[node]);
          if (d < bestM) {
            bestM = d;
            best = node;
          }
        }
      }
    }
  }
  if (best < 0 || bestM > maxM) return null;

  let streetName = '';
  for (let e = mg.offsets[best]; e < mg.offsets[best + 1]; e += 1) {
    if (mg.name[e] !== 0) {
      streetName = graph.names[mg.name[e]];
      break;
    }
  }
  return { node: best, lat: graph.lat[best], lng: graph.lng[best], distanceM: bestM, streetName };
}

class MinHeap {
  private keys: number[] = [];
  private values: number[] = [];

  get size() {
    return this.keys.length;
  }

  push(key: number, value: number) {
    let i = this.keys.length;
    this.keys.push(key);
    this.values.push(value);
    while (i > 0) {
      const parent = (i - 1) >> 1;
      if (this.keys[parent] <= key) break;
      this.keys[i] = this.keys[parent];
      this.values[i] = this.values[parent];
      i = parent;
    }
    this.keys[i] = key;
    this.values[i] = value;
  }

  pop(): number {
    const top = this.values[0];
    const lastKey = this.keys.pop()!;
    const lastValue = this.values.pop()!;
    const n = this.keys.length;
    if (n > 0) {
      let i = 0;
      for (;;) {
        let child = 2 * i + 1;
        if (child >= n) break;
        if (child + 1 < n && this.keys[child + 1] < this.keys[child]) child += 1;
        if (this.keys[child] >= lastKey) break;
        this.keys[i] = this.keys[child];
        this.values[i] = this.values[child];
        i = child;
      }
      this.keys[i] = lastKey;
      this.values[i] = lastValue;
    }
    return top;
  }
}

export interface PathResult {
  nodes: number[];
  edges: number[];
  distanceM: number;
  durationS: number;
}

export function shortestPath(graph: RoadGraph, mode: Mode, optimize: Optimize, start: number, goal: number): PathResult | null {
  const mg = graph.modes[mode];
  const n = graph.lat.length;
  const maxSpeed = mode === 'walk' ? WALK_SPEED_MS : MAX_DRIVE_SPEED_MS;
  const h = (node: number) => {
    const d = haversineM(graph.lat[node], graph.lng[node], graph.lat[goal], graph.lng[goal]);
    return optimize === 'distance' ? d : d / maxSpeed;
  };

  const g = new Float64Array(n).fill(Infinity);
  const prev = new Int32Array(n).fill(-1);
  const closed = new Uint8Array(n);
  const heap = new MinHeap();
  g[start] = 0;
  heap.push(h(start), start);

  while (heap.size > 0) {
    const u = heap.pop();
    if (closed[u]) continue;
    closed[u] = 1;
    if (u === goal) break;
    for (let e = mg.offsets[u]; e < mg.offsets[u + 1]; e += 1) {
      const v = mg.to[e];
      if (closed[v]) continue;
      const cost = g[u] + (optimize === 'distance' ? mg.len[e] : mg.time[e]);
      if (cost < g[v]) {
        g[v] = cost;
        prev[v] = e;
        heap.push(cost + h(v), v);
      }
    }
  }
  if (!closed[goal]) return null;

  const edges: number[] = [];
  const nodes: number[] = [goal];
  let distanceM = 0;
  let durationS = 0;
  for (let node = goal; node !== start; ) {
    const e = prev[node];
    edges.push(e);
    distanceM += mg.len[e];
    durationS += mg.time[e];
    node = mg.from[e];
    nodes.push(node);
  }
  edges.reverse();
  nodes.reverse();
  return { nodes, edges, distanceM, durationS };
}

export interface ReachResult {
  distanceM: number;
  durationS: number;
}

export function reachTargets(
  graph: RoadGraph,
  mode: Mode,
  optimize: Optimize,
  start: number,
  targets: Set<number>,
  limit: number,
): Map<number, ReachResult> {
  const mg = graph.modes[mode];
  const n = graph.lat.length;
  const cost = new Float64Array(n).fill(Infinity);
  const dist = new Float64Array(n);
  const time = new Float64Array(n);
  const closed = new Uint8Array(n);
  const found = new Map<number, ReachResult>();
  const heap = new MinHeap();
  cost[start] = 0;
  heap.push(0, start);

  while (heap.size > 0 && found.size < targets.size) {
    const u = heap.pop();
    if (closed[u]) continue;
    closed[u] = 1;
    if (cost[u] > limit) break;
    if (targets.has(u)) found.set(u, { distanceM: dist[u], durationS: time[u] });
    for (let e = mg.offsets[u]; e < mg.offsets[u + 1]; e += 1) {
      const v = mg.to[e];
      if (closed[v]) continue;
      const c = cost[u] + (optimize === 'distance' ? mg.len[e] : mg.time[e]);
      if (c < cost[v]) {
        cost[v] = c;
        dist[v] = dist[u] + mg.len[e];
        time[v] = time[u] + mg.time[e];
        heap.push(c, v);
      }
    }
  }
  return found;
}

export { bearingDeg, haversineM };
