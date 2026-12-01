import { useEffect, useRef } from 'react';
import L from 'leaflet';

interface LocationPickerProps {
  lat: number | null;
  lng: number | null;
  center: [number, number];
  on_change: (lat: number, lng: number) => void;
}

const marker_icon = () =>
  L.divIcon({
    className: 'picker-pin',
    html: '<span class="picker-pin-dot"></span>',
    iconSize: [28, 28],
    iconAnchor: [14, 14],
  });

export function LocationPicker({ lat, lng, center, on_change }: LocationPickerProps) {
  const node = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map | null>(null);
  const marker = useRef<L.Marker | null>(null);
  const callback = useRef(on_change);
  callback.current = on_change;

  useEffect(() => {
    if (!node.current || map.current) return;
    const instance = L.map(node.current, { center: lat !== null && lng !== null ? [lat, lng] : center, zoom: lat !== null && lng !== null ? 16 : 13 });
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '&copy; OpenStreetMap contributors' }).addTo(instance);
    instance.on('click', event => callback.current(event.latlng.lat, event.latlng.lng));
    map.current = instance;
    return () => {
      instance.remove();
      map.current = null;
      marker.current = null;
    };
  }, []);

  useEffect(() => {
    const instance = map.current;
    if (!instance) return;
    if (lat === null || lng === null || Number.isNaN(lat) || Number.isNaN(lng)) {
      marker.current?.remove();
      marker.current = null;
      return;
    }
    if (!marker.current) {
      const created = L.marker([lat, lng], { draggable: true, icon: marker_icon(), keyboard: true, title: 'Store location' }).addTo(instance);
      created.on('dragend', () => {
        const point = created.getLatLng();
        callback.current(point.lat, point.lng);
      });
      marker.current = created;
    } else {
      marker.current.setLatLng([lat, lng]);
    }
    if (!instance.getBounds().contains([lat, lng])) instance.panTo([lat, lng]);
  }, [lat, lng]);

  return <div ref={node} className="picker-map" role="application" aria-label="Map. Click to place the store location." />;
}
