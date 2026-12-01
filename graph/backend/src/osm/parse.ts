export type Tags = Record<string, string>;

export interface RawWay {
  id: number;
  nodes: number[];
  tags: Tags;
}

export interface RawPlace {
  osmType: 'node' | 'way';
  osmId: number;
  tags: Tags;
  lat?: number;
  lng?: number;
  wayNodes?: number[];
}

export interface ParsedFile {
  nodes: Map<number, [number, number]>;
  ways: RawWay[];
  places: RawPlace[];
}

const STORE_SHOPS = new Set(['supermarket', 'convenience', 'frozen_food', 'butcher', 'seafood', 'greengrocer', 'wholesale', 'food', 'general', 'department_store', 'deli', 'ice_cream', 'variety_store', 'mall']);

export function isStore(tags: Tags): boolean {
  return Boolean((tags.shop && STORE_SHOPS.has(tags.shop)) || tags.amenity === 'ice_cream');
}

function isNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

export function parseOverpass(json: unknown, file: string, synthetic: Map<string, number>): ParsedFile {
  const elements = Array.isArray(json) ? json : (json as { elements?: unknown })?.elements;
  if (!Array.isArray(elements)) {
    throw new Error(`${file}: expected OSM JSON with an "elements" array (export "raw OSM data" or use [out:json] in Overpass)`);
  }

  const nodes = new Map<number, [number, number]>();
  const ways: RawWay[] = [];
  const places: RawPlace[] = [];

  const syntheticId = (lat: number, lng: number): number => {
    const key = `${lat.toFixed(7)},${lng.toFixed(7)}`;
    let id = synthetic.get(key);
    if (id === undefined) {
      id = -(synthetic.size + 1);
      synthetic.set(key, id);
    }
    return id;
  };

  for (const element of elements as any[]) {
    if (!element || typeof element !== 'object') continue;
    const tags: Tags = element.tags && typeof element.tags === 'object' ? element.tags : {};

    if (element.type === 'node' && isNumber(element.id) && isNumber(element.lat) && isNumber(element.lon)) {
      nodes.set(element.id, [element.lat, element.lon]);
      if (isStore(tags)) places.push({ osmType: 'node', osmId: element.id, tags, lat: element.lat, lng: element.lon });
      continue;
    }

    if (element.type !== 'way' || !isNumber(element.id)) continue;
    const geometry: { lat: number; lon: number }[] | undefined = Array.isArray(element.geometry) ? element.geometry : undefined;
    let ids: number[] = Array.isArray(element.nodes) ? element.nodes.filter(isNumber) : [];

    if (geometry && (ids.length === 0 || ids.length !== geometry.length)) {
      ids = geometry.map(point => syntheticId(point.lat, point.lon));
    }
    if (geometry && ids.length === geometry.length) {
      geometry.forEach((point, index) => {
        if (point && isNumber(point.lat) && isNumber(point.lon) && !nodes.has(ids[index])) nodes.set(ids[index], [point.lat, point.lon]);
      });
    }

    ways.push({ id: element.id, nodes: ids, tags });

    if (isStore(tags)) {
      const center = element.center;
      places.push({
        osmType: 'way',
        osmId: element.id,
        tags,
        lat: center && isNumber(center.lat) ? center.lat : undefined,
        lng: center && isNumber(center.lon) ? center.lon : undefined,
        wayNodes: ids,
      });
    }
  }

  return { nodes, ways, places };
}
