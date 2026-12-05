import { useEffect, useState } from 'react';
import { ArrowUp, ArrowUpLeft, ArrowUpRight, CornerUpLeft, CornerUpRight, Flag, MoveLeft, MoveRight, Navigation, RotateCcw, Footprints, Car } from 'lucide-react';
import { ApiError, error_message, http, query_string } from '../../lib/api';
import { format_distance, format_duration } from '../../lib/format';
import type { Optimize, Origin, RouteResult, TravelMode } from '../../lib/types';
import { Banner, Spinner } from '../ui/feedback';

const MANEUVER_ICONS: Record<string, typeof ArrowUp> = {
  depart: Navigation,
  straight: ArrowUp,
  slight_left: ArrowUpLeft,
  slight_right: ArrowUpRight,
  left: CornerUpLeft,
  right: CornerUpRight,
  sharp_left: MoveLeft,
  sharp_right: MoveRight,
  uturn: RotateCcw,
  arrive: Flag,
};

interface RoutePanelProps {
  store_id: string;
  origin: Origin;
  mode: TravelMode;
  optimize: Optimize;
  on_mode: (mode: TravelMode) => void;
  on_optimize: (optimize: Optimize) => void;
  on_route: (route: RouteResult | null) => void;
}

export function RoutePanel({ store_id, origin, mode, optimize, on_mode, on_optimize, on_route }: RoutePanelProps) {
  const [route, set_route] = useState<RouteResult | null>(null);
  const [loading, set_loading] = useState(true);
  const [error, set_error] = useState<string | null>(null);
  const [attempt, set_attempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    set_loading(true);
    set_error(null);
    http
      .get<RouteResult>(`/graph/route${query_string({ store_id, from_lat: origin.lat, from_lng: origin.lng, mode, optimize })}`, controller.signal)
      .then(result => {
        set_route(result);
        on_route(result);
      })
      .catch(failure => {
        if ((failure as Error).name === 'AbortError') return;
        set_route(null);
        on_route(null);
        set_error(failure instanceof ApiError && failure.status < 500 ? failure.message : error_message(failure));
      })
      .finally(() => !controller.signal.aborted && set_loading(false));
    return () => controller.abort();
  }, [store_id, origin.lat, origin.lng, mode, optimize, attempt]);

  useEffect(() => () => on_route(null), []);

  return (
    <section className="route-panel" aria-label="Directions">
      <div className="route-panel-controls">
        <div className="segmented" role="group" aria-label="Travel Mode">
          <button type="button" aria-pressed={mode === 'drive'} onClick={() => on_mode('drive')}>
            <Car size={16} aria-hidden="true" />
            Drive
          </button>
          <button type="button" aria-pressed={mode === 'walk'} onClick={() => on_mode('walk')}>
            <Footprints size={16} aria-hidden="true" />
            Walk
          </button>
        </div>
        <div className="segmented" role="group" aria-label="Route Preference">
          <button type="button" aria-pressed={optimize === 'distance'} onClick={() => on_optimize('distance')}>
            Shortest
          </button>
          <button type="button" aria-pressed={optimize === 'time'} onClick={() => on_optimize('time')}>
            Fastest
          </button>
        </div>
      </div>

      {loading && !route ? (
        <div className="route-panel-state">
          <Spinner label="Finding the Route" />
          <span>Finding the Best Route</span>
        </div>
      ) : error ? (
        <Banner kind="warning" action={<button type="button" className="btn btn-outline btn-sm" onClick={() => set_attempt(value => value + 1)}>Try Again</button>}>
          {error}
        </Banner>
      ) : route ? (
        <div className={loading ? 'is-refreshing' : ''}>
          <div className="route-summary">
            <div>
              <strong className="route-summary-main">{format_distance(route.distanceM)}</strong>
              <span className="route-summary-sub">{format_duration(route.durationS)} by {mode === 'walk' ? 'foot' : 'car'}</span>
            </div>
            <p className="route-summary-note">Straight line is {format_distance(route.straightM)}. The road route is {Math.max(0, Math.round((route.roadDistanceM / Math.max(route.straightM, 1) - 1) * 100))}% longer.</p>
          </div>
          <ol className="route-steps">
            {route.steps.map((step, index) => {
              const Icon = MANEUVER_ICONS[step.maneuver] ?? ArrowUp;
              return (
                <li key={`${index}-${step.instruction}`}>
                  <span className="route-step-icon">
                    <Icon size={16} aria-hidden="true" />
                  </span>
                  <span className="route-step-text">{step.instruction}</span>
                  {step.distanceM > 0 && <span className="route-step-distance">{format_distance(step.distanceM)}</span>}
                </li>
              );
            })}
          </ol>
        </div>
      ) : null}
    </section>
  );
}
