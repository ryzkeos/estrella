import { Car, Footprints, LocateFixed, MapPin, Navigation, X } from 'lucide-react';
import type { Origin, TravelMode } from '../../lib/types';
import { Spinner } from '../ui/feedback';

interface OriginPanelProps {
  origin: Origin | null;
  locating: boolean;
  on_locate: () => void;
  on_pick: () => void;
  on_clear: () => void;
  mode?: TravelMode;
  on_mode?: (mode: TravelMode) => void;
}

export function OriginPanel({ origin, locating, on_locate, on_pick, on_clear, mode, on_mode }: OriginPanelProps) {
  const label = origin ? (origin.source === 'gps' ? 'Current Location' : 'Pinned on Map') : 'Not Set';
  return (
    <section className="origin-panel" data-set={origin ? 'true' : 'false'} aria-label="Starting Point">
      <div className="origin-summary">
        <span className="origin-badge" aria-hidden="true">
          {origin ? <Navigation size={20} /> : <MapPin size={20} />}
        </span>
        <div className="origin-text">
          <span className="origin-title">Starting Point</span>
          <span className="origin-value">{label}</span>
        </div>
        {origin && (
          <button type="button" className="icon-btn origin-clear" aria-label="Clear Starting Point" onClick={on_clear}>
            <X size={18} aria-hidden="true" />
          </button>
        )}
      </div>
      <div className="origin-actions">
        <button type="button" className="btn btn-route" onClick={on_locate} disabled={locating}>
          {locating ? <Spinner label="Locating" /> : <LocateFixed size={18} aria-hidden="true" />}
          {locating ? 'Locating' : origin ? 'Update Location' : 'Use My Location'}
        </button>
        <button type="button" className="btn btn-outline" onClick={on_pick}>
          <MapPin size={18} aria-hidden="true" />
          Pick on Map
        </button>
      </div>
      {mode && on_mode && (
        <div className="segmented origin-mode" role="group" aria-label="Travel Mode">
          <button type="button" aria-pressed={mode === 'drive'} onClick={() => on_mode('drive')}>
            <Car size={16} aria-hidden="true" />
            Drive
          </button>
          <button type="button" aria-pressed={mode === 'walk'} onClick={() => on_mode('walk')}>
            <Footprints size={16} aria-hidden="true" />
            Walk
          </button>
        </div>
      )}
    </section>
  );
}
