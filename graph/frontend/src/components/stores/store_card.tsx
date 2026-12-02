import { Link } from 'react-router-dom';
import { Heart, MapPin, Route, Snowflake, Truck, ShoppingBag } from 'lucide-react';
import { STORE_TYPE_LABELS, TAG_LABELS, format_address, format_distance, format_duration, format_price } from '../../lib/format';
import type { Store, TravelMode } from '../../lib/types';
import { Stars } from '../ui/stars';
import { StoreTypeIcon } from '../ui/icons';

interface StoreCardProps {
  store: Store;
  mode: TravelMode;
  selected?: boolean;
  has_origin: boolean;
  on_select?: (id: string) => void;
  on_route?: (id: string) => void;
  on_favorite?: (id: string, next: boolean) => void;
  route_active?: boolean;
}

export function StoreCard({ store, mode, selected, has_origin, on_select, on_route, on_favorite, route_active }: StoreCardProps) {
  const distance = has_origin && store.distanceM !== null && store.distanceM !== undefined;
  return (
    <article className={`store-card ${selected ? 'store-card-selected' : ''}`} onMouseEnter={() => on_select?.(store.id)} data-store-id={store.id}>
      <div className="store-card-media">
        {store.imageUrl ? <img src={store.imageUrl} alt="" loading="lazy" /> : <StoreTypeIcon type={store.storeType} size={34} />}
      </div>
      <div className="store-card-body">
        <header className="store-card-head">
          <div className="store-card-title">
            <h3>
              <Link to={`/store/${store.id}`} title={store.name}>
                {store.name}
              </Link>
            </h3>
            <p className="store-card-type">{STORE_TYPE_LABELS[store.storeType] ?? store.storeType}</p>
          </div>
          {on_favorite && (
            <button type="button" className="icon-btn" aria-pressed={Boolean(store.isFavorite)} aria-label={store.isFavorite ? `Remove ${store.name} from saved stores` : `Save ${store.name}`} onClick={() => on_favorite(store.id, !store.isFavorite)}>
              <Heart size={20} aria-hidden="true" fill={store.isFavorite ? 'currentColor' : 'none'} />
            </button>
          )}
        </header>

        <div className="store-card-meta">
          <span className={`open-state ${store.isOpen ? 'open-state-open' : 'open-state-closed'}`}>
            <span className="open-dot" aria-hidden="true" />
            {store.openLabel}
          </span>
          <span className="store-card-rating">
            <Stars value={store.averageRating} size={14} />
            <span>{store.reviewCount === 0 ? 'No ratings' : `${store.averageRating.toFixed(1)} (${store.reviewCount})`}</span>
          </span>
        </div>

        <p className="store-card-address" title={format_address(store.address)}>
          <MapPin size={14} aria-hidden="true" />
          <span>{format_address(store.address)}</span>
        </p>

        {store.matches && store.matches.length > 0 && (
          <ul className="match-list" aria-label="Matching products">
            {store.matches.map(product => (
              <li key={product.id} className={product.inStock ? '' : 'match-out'}>
                <span className="match-name" title={product.name}>
                  {product.name}
                  {product.sizeLabel ? <span className="match-size"> {product.sizeLabel}</span> : null}
                </span>
                <span className="match-price">{product.inStock ? format_price(product.price, product.currency) : 'Out of stock'}</span>
              </li>
            ))}
            {(store.matchCount ?? 0) > store.matches.length && <li className="match-more">+{(store.matchCount ?? 0) - store.matches.length} more matching products</li>}
          </ul>
        )}

        <div className="store-card-tags">
          {store.coldChain && (
            <span className="badge badge-info">
              <Snowflake size={12} aria-hidden="true" />
              Cold chain
            </span>
          )}
          {store.offersDelivery && (
            <span className="badge">
              <Truck size={12} aria-hidden="true" />
              Delivery
            </span>
          )}
          {store.offersPickup && (
            <span className="badge">
              <ShoppingBag size={12} aria-hidden="true" />
              Pickup
            </span>
          )}
          {store.matches?.[0]?.tags.slice(0, 2).map(tag => (
            <span key={tag} className="badge badge-success">
              {TAG_LABELS[tag] ?? tag}
            </span>
          ))}
        </div>
      </div>

      <footer className="store-card-foot">
        {distance ? (
          <div className="route-chip" title={store.routed ? 'Distance along real roads' : 'Estimated from the straight line'}>
            <Route size={16} aria-hidden="true" />
            <strong>{format_distance(store.distanceM)}</strong>
            <span>
              {format_duration(store.durationS)} {mode === 'walk' ? 'walk' : 'drive'}
              {store.routed ? '' : ', estimated'}
            </span>
          </div>
        ) : (
          <span className="route-chip route-chip-quiet">Set your location to see road distance</span>
        )}
        <div className="store-card-actions">
          {on_route && (
            <button type="button" className={`btn btn-sm ${route_active ? 'btn-route' : 'btn-outline'}`} onClick={() => on_route(store.id)} disabled={!has_origin} title={has_origin ? undefined : 'Set your location first'}>
              <Route size={16} aria-hidden="true" />
              {route_active ? 'Hide route' : 'Show route'}
            </button>
          )}
          <Link to={`/store/${store.id}`} className="btn btn-sm btn-primary">
            View store
          </Link>
        </div>
      </footer>
    </article>
  );
}

export function StoreCardSkeleton() {
  return (
    <div className="store-card store-card-skeleton" aria-hidden="true">
      <span className="skeleton store-card-media" />
      <div className="store-card-body">
        <span className="skeleton" style={{ width: '60%', height: '1.2rem' }} />
        <span className="skeleton" style={{ width: '35%', height: '0.9rem' }} />
        <span className="skeleton" style={{ width: '80%', height: '0.9rem' }} />
        <span className="skeleton" style={{ width: '50%', height: '0.9rem' }} />
      </div>
      <div className="store-card-foot">
        <span className="skeleton" style={{ width: '45%', height: '2.25rem' }} />
        <span className="skeleton" style={{ width: '30%', height: '2.25rem' }} />
      </div>
    </div>
  );
}
