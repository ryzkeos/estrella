import { useCallback, useState } from 'react';
import type { Origin } from './types';

const STORAGE_KEY = 'cold_route_origin';

function read_origin(): Origin | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const value = JSON.parse(raw) as Origin;
    if (typeof value.lat === 'number' && typeof value.lng === 'number') return value;
  } catch {
    return null;
  }
  return null;
}

function write_origin(origin: Origin | null) {
  try {
    if (origin) localStorage.setItem(STORAGE_KEY, JSON.stringify(origin));
    else localStorage.removeItem(STORAGE_KEY);
  } catch {
    return;
  }
}

export function use_origin() {
  const [origin, set_origin] = useState<Origin | null>(read_origin);
  const [locating, set_locating] = useState(false);
  const [geo_error, set_geo_error] = useState<string | null>(null);

  const update = useCallback((next: Origin | null) => {
    set_origin(next);
    write_origin(next);
  }, []);

  const from_map = useCallback((lat: number, lng: number) => {
    set_geo_error(null);
    update({ lat, lng, source: 'map' });
  }, [update]);

  const from_gps = useCallback(() => {
    if (!('geolocation' in navigator)) {
      set_geo_error('This browser cannot share your location. Click the map instead.');
      return;
    }
    set_locating(true);
    set_geo_error(null);
    navigator.geolocation.getCurrentPosition(
      position => {
        set_locating(false);
        update({ lat: position.coords.latitude, lng: position.coords.longitude, source: 'gps' });
      },
      error => {
        set_locating(false);
        set_geo_error(error.code === error.PERMISSION_DENIED ? 'Location access was blocked. Click the map to set your location instead.' : 'Your location could not be found. Click the map instead.');
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 },
    );
  }, [update]);

  const clear = useCallback(() => {
    set_geo_error(null);
    update(null);
  }, [update]);

  return { origin, locating, geo_error, from_map, from_gps, clear };
}
