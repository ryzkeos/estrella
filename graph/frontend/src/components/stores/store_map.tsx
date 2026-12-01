import { useEffect, useRef } from 'react';
import L from 'leaflet';
import type { Marker, Origin, RouteResult } from '../../lib/types';

interface StoreMapProps {
  markers: Marker[];
  selected_id?: string | null;
  origin?: Origin | null;
  route?: RouteResult | null;
  on_select?: (id: string) => void;
  on_pick_origin?: (lat: number, lng: number) => void;
  fit_key?: string;
  default_center?: [number, number];
  label: string;
  scroll_zoom?: boolean;
}

const DEFAULT_CENTER: [number, number] = [14.6, 121.0];

function css_var(name: string, fallback: string) {
  const value = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  return value || fallback;
}

const origin_icon = () =>
  L.divIcon({
    className: 'origin-pin',
    html: '<span class="origin-pin-ring"></span><span class="origin-pin-dot"></span>',
    iconSize: [34, 34],
    iconAnchor: [17, 17],
  });

const selected_icon = () =>
  L.divIcon({
    className: 'store-pin',
    html: '<span class="store-pin-body"></span>',
    iconSize: [30, 38],
    iconAnchor: [15, 38],
  });

export function StoreMap({ markers, selected_id, origin, route, on_select, on_pick_origin, fit_key, default_center, label, scroll_zoom = true }: StoreMapProps) {
  const node = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map | null>(null);
  const store_layer = useRef<L.LayerGroup | null>(null);
  const route_layer = useRef<L.LayerGroup | null>(null);
  const origin_marker = useRef<L.Marker | null>(null);
  const selected_marker = useRef<L.Marker | null>(null);
  const handlers = useRef({ on_select, on_pick_origin });
  const fitted = useRef<string | null>(null);
  handlers.current = { on_select, on_pick_origin };

  useEffect(() => {
    if (!node.current || map.current) return;
    const renderer = L.canvas({ padding: 0.5 });
    const instance = L.map(node.current, { center: default_center ?? DEFAULT_CENTER, zoom: 13, renderer, scrollWheelZoom: scroll_zoom, zoomControl: true });
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '&copy; OpenStreetMap contributors' }).addTo(instance);
    store_layer.current = L.layerGroup().addTo(instance);
    route_layer.current = L.layerGroup().addTo(instance);
    instance.on('click', event => handlers.current.on_pick_origin?.(event.latlng.lat, event.latlng.lng));
    map.current = instance;
    const resize = new ResizeObserver(() => instance.invalidateSize());
    resize.observe(node.current);
    return () => {
      resize.disconnect();
      instance.stop();
      store_layer.current?.clearLayers();
      instance.off();
      instance.remove();
      const pending = (renderer as unknown as { _redrawRequest?: number })._redrawRequest;
      if (pending) L.Util.cancelAnimFrame(pending);
      const inert = renderer as unknown as { _clear: () => void; _draw: () => void };
      inert._clear = () => undefined;
      inert._draw = () => undefined;
      map.current = null;
      store_layer.current = null;
      route_layer.current = null;
      origin_marker.current = null;
      selected_marker.current = null;
      fitted.current = null;
    };
  }, []);

  useEffect(() => {
    const layer = store_layer.current;
    if (!layer) return;
    layer.clearLayers();
    const open = css_var('--color-primary', '#0b6e7f');
    const closed = css_var('--color-text-soft', '#7a909a');
    for (const marker of markers) {
      const circle = L.circleMarker([marker.lat, marker.lng], {
        radius: 7,
        weight: 2,
        color: '#ffffff',
        fillColor: marker.isOpen ? open : closed,
        fillOpacity: 0.95,
      });
      circle.bindTooltip(marker.name, { direction: 'top', offset: [0, -6] });
      circle.on('click', event => {
        L.DomEvent.stopPropagation(event);
        handlers.current.on_select?.(marker.id);
      });
      circle.addTo(layer);
    }
  }, [markers]);

  useEffect(() => {
    const instance = map.current;
    if (!instance) return;
    selected_marker.current?.remove();
    selected_marker.current = null;
    const target = markers.find(marker => marker.id === selected_id);
    if (!target) return;
    selected_marker.current = L.marker([target.lat, target.lng], { icon: selected_icon(), zIndexOffset: 900, keyboard: false, interactive: false }).addTo(instance);
    if (!instance.getBounds().pad(-0.1).contains([target.lat, target.lng]) && !route) instance.panTo([target.lat, target.lng]);
  }, [selected_id, markers, route]);

  useEffect(() => {
    const instance = map.current;
    if (!instance) return;
    origin_marker.current?.remove();
    origin_marker.current = null;
    if (!origin) return;
    const marker = L.marker([origin.lat, origin.lng], { icon: origin_icon(), draggable: Boolean(handlers.current.on_pick_origin), zIndexOffset: 1000, title: 'Your starting point' }).addTo(instance);
    marker.on('dragend', () => {
      const point = marker.getLatLng();
      handlers.current.on_pick_origin?.(point.lat, point.lng);
    });
    origin_marker.current = marker;
  }, [origin]);

  useEffect(() => {
    const instance = map.current;
    const layer = route_layer.current;
    if (!instance || !layer) return;
    layer.clearLayers();
    if (!route) return;
    const color = css_var('--color-route', '#d9480f');
    L.polyline(route.geometry, { color: '#ffffff', weight: 9, opacity: 0.95, lineCap: 'round', lineJoin: 'round' }).addTo(layer);
    const line = L.polyline(route.geometry, { color, weight: 5, opacity: 1, lineCap: 'round', lineJoin: 'round' }).addTo(layer);
    L.polyline([[route.start.lat, route.start.lng], [route.start.snapLat, route.start.snapLng]], { color, weight: 3, dashArray: '2 6' }).addTo(layer);
    L.polyline([[route.end.snapLat, route.end.snapLng], [route.end.lat, route.end.lng]], { color, weight: 3, dashArray: '2 6' }).addTo(layer);
    instance.fitBounds(line.getBounds().pad(0.2), { maxZoom: 17 });
  }, [route]);

  useEffect(() => {
    const instance = map.current;
    if (!instance || route) return;
    const key = fit_key ?? '';
    if (fitted.current === key) return;
    const points: [number, number][] = markers.map(marker => [marker.lat, marker.lng]);
    if (origin) points.push([origin.lat, origin.lng]);
    if (points.length === 0) return;
    fitted.current = key;
    instance.fitBounds(L.latLngBounds(points).pad(0.15), { maxZoom: 16, animate: false });
  }, [fit_key, markers, origin, route]);

  return <div ref={node} className="store-map" role="application" aria-label={label} />;
}
