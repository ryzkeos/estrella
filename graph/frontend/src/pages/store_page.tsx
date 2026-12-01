import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, BadgeCheck, Clock, Crosshair, Globe, Heart, MapPin, MessageSquare, Phone, Route, Search, ShoppingBag, Snowflake, Store as StoreIcon, Trash2, Truck } from 'lucide-react';
import { use_auth } from '../context/auth_context';
import { use_toast } from '../context/toast_context';
import { ApiError, error_message, http, query_string } from '../lib/api';
import { DAY_KEYS, DAY_LABELS, PRICE_LABELS, STORE_TYPE_LABELS, TAG_LABELS, format_address, format_date, format_price, today_key } from '../lib/format';
import { use_document_title } from '../lib/hooks';
import { use_origin } from '../lib/origin';
import type { Marker, Optimize, Product, Review, RouteResult, Store, TravelMode } from '../lib/types';
import { SiteFooter } from '../components/layout/app_shell';
import { RoutePanel } from '../components/stores/route_panel';
import { StoreMap } from '../components/stores/store_map';
import { Banner, EmptyState, ErrorState, Skeleton, Spinner } from '../components/ui/feedback';
import { TextArea, TextField } from '../components/ui/field';
import { CategoryIcon, StoreTypeIcon } from '../components/ui/icons';
import { use_confirm } from '../components/ui/modal';
import { StarInput, Stars } from '../components/ui/stars';

function ProductsSection({ store }: { store: Store }) {
  const [category, set_category] = useState('');
  const [text, set_text] = useState('');
  const [in_stock, set_in_stock] = useState(false);
  const [tag, set_tag] = useState<string[]>([]);
  const [products, set_products] = useState<Product[] | null>(null);
  const [error, set_error] = useState<string | null>(null);
  const [attempt, set_attempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      http
        .get<{ data: Product[] }>(`/stores/${store.id}/products${query_string({ category, q: text, in_stock, tag })}`, controller.signal)
        .then(result => {
          set_products(result.data);
          set_error(null);
        })
        .catch(failure => (failure as Error).name !== 'AbortError' && set_error(error_message(failure)));
    }, 200);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [store.id, category, text, in_stock, tag, attempt]);

  const groups = useMemo(() => {
    const map = new Map<string, Product[]>();
    for (const product of products ?? []) {
      const key = product.categoryName ?? 'Other';
      map.set(key, [...(map.get(key) ?? []), product]);
    }
    return [...map.entries()];
  }, [products]);

  const dietary = ['halal', 'vegan', 'vegetarian', 'gluten_free', 'dairy_free'];

  return (
    <section className="card card-pad store-section" aria-labelledby="products_title">
      <h2 id="products_title">Frozen products</h2>
      <div className="store-section-filters">
        <TextField label="Search this store's products" type="search" value={text} onChange={event => set_text(event.target.value)} maxLength={80} adornment={<Search size={18} className="field-icon" aria-hidden="true" />} />
        <div className="chip-scroller" role="group" aria-label="Product categories">
          <button type="button" className="chip" aria-pressed={category === ''} onClick={() => set_category('')}>
            All
          </button>
          {(store.categories ?? []).map(item => (
            <button key={item.id} type="button" className="chip" aria-pressed={category === item.slug} onClick={() => set_category(category === item.slug ? '' : item.slug)}>
              <CategoryIcon name={item.icon} size={16} />
              {item.name}
            </button>
          ))}
        </div>
        <div className="chip-scroller" role="group" aria-label="Product filters">
          <button type="button" className="chip" aria-pressed={in_stock} onClick={() => set_in_stock(value => !value)}>
            In stock only
          </button>
          {dietary.map(item => (
            <button key={item} type="button" className="chip" aria-pressed={tag.includes(item)} onClick={() => set_tag(current => (current.includes(item) ? current.filter(value => value !== item) : [...current, item]))}>
              {TAG_LABELS[item]}
            </button>
          ))}
        </div>
      </div>

      {error ? (
        <ErrorState message={error} on_retry={() => set_attempt(value => value + 1)} />
      ) : !products ? (
        <div className="product-skeletons" aria-busy="true">
          {Array.from({ length: 4 }).map((_, index) => (
            <Skeleton key={index} height="3.5rem" />
          ))}
        </div>
      ) : products.length === 0 ? (
        <EmptyState icon={<ShoppingBag size={52} strokeWidth={1.5} />} title="No products found" message="This store has no products that match these filters." />
      ) : (
        groups.map(([name, items]) => (
          <div key={name} className="product-group">
            <h3>{name}</h3>
            <ul className="product-list">
              {items.map(product => (
                <li key={product.id} className={`product-row ${product.inStock ? '' : 'product-out'}`}>
                  <div className="product-main">
                    <span className="product-name" title={product.name}>{product.name}</span>
                    <span className="product-sub">
                      {[product.brand, product.sizeLabel].filter(Boolean).join(', ')}
                    </span>
                    {product.tags.length > 0 && (
                      <span className="product-tags">
                        {product.tags.map(item => (
                          <span key={item} className="badge badge-success">{TAG_LABELS[item] ?? item}</span>
                        ))}
                      </span>
                    )}
                  </div>
                  <div className="product-price">
                    <strong>{format_price(product.price, product.currency)}</strong>
                    <span className={product.inStock ? 'product-stock' : 'product-stock product-stock-out'}>{product.inStock ? 'In stock' : 'Out of stock'}</span>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        ))
      )}
    </section>
  );
}

function ReviewsSection({ store, on_changed }: { store: Store; on_changed: () => void }) {
  const { user } = use_auth();
  const toast = use_toast();
  const confirm = use_confirm();
  const [reviews, set_reviews] = useState<Review[] | null>(null);
  const [error, set_error] = useState<string | null>(null);
  const [rating, set_rating] = useState(0);
  const [comment, set_comment] = useState('');
  const [saving, set_saving] = useState(false);
  const [rating_error, set_rating_error] = useState('');
  const [attempt, set_attempt] = useState(0);

  useEffect(() => {
    http
      .get<{ data: Review[] }>(`/stores/${store.id}/reviews`)
      .then(result => {
        set_reviews(result.data);
        const mine = result.data.find(review => review.userId === user?.id);
        if (mine) {
          set_rating(mine.rating);
          set_comment(mine.comment ?? '');
        }
        set_error(null);
      })
      .catch(failure => set_error(error_message(failure)));
  }, [store.id, user?.id, attempt]);

  const mine = reviews?.find(review => review.userId === user?.id);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (saving) return;
    if (rating === 0) return set_rating_error('Choose a star rating');
    set_rating_error('');
    set_saving(true);
    try {
      await http.post(`/stores/${store.id}/reviews`, { rating, comment: comment.trim() || undefined });
      toast.success(mine ? 'Review updated' : 'Thanks for your review');
      set_attempt(value => value + 1);
      on_changed();
    } catch (failure) {
      toast.error(error_message(failure));
    } finally {
      set_saving(false);
    }
  };

  const remove = async () => {
    if (!(await confirm({ title: 'Delete your review?', message: 'Your rating and comment will be removed.', confirm_label: 'Delete review', danger: true }))) return;
    try {
      await http.delete(`/stores/${store.id}/reviews/mine`);
      set_rating(0);
      set_comment('');
      toast.success('Review deleted');
      set_attempt(value => value + 1);
      on_changed();
    } catch (failure) {
      toast.error(error_message(failure));
    }
  };

  const distribution = store.ratingDistribution ?? {};
  const max = Math.max(1, ...Object.values(distribution));

  return (
    <section className="card card-pad store-section" aria-labelledby="reviews_title">
      <h2 id="reviews_title">Reviews</h2>
      <div className="review-summary">
        <div className="review-score">
          <strong>{store.reviewCount === 0 ? '0.0' : store.averageRating.toFixed(1)}</strong>
          <Stars value={store.averageRating} />
          <span>{store.reviewCount} {store.reviewCount === 1 ? 'review' : 'reviews'}</span>
        </div>
        <ul className="rating-bars" aria-label="Rating breakdown">
          {[5, 4, 3, 2, 1].map(star => (
            <li key={star}>
              <span>{star} star</span>
              <span className="bar-track"><span className="bar-fill" style={{ width: `${((distribution[star] ?? 0) / max) * 100}%` }} /></span>
              <span className="bar-value">{distribution[star] ?? 0}</span>
            </li>
          ))}
        </ul>
      </div>

      {user ? (
        <form onSubmit={submit} noValidate className="review-form">
          <h3>{mine ? 'Your review' : 'Write a review'}</h3>
          <StarInput value={rating} on_change={set_rating} />
          {rating_error && <p className="field-message field-error" role="alert">{rating_error}</p>}
          <TextArea label="Comment (optional)" value={comment} onChange={event => set_comment(event.target.value)} maxLength={600} />
          <div className="form-actions">
            {mine && (
              <button type="button" className="btn btn-danger-outline" onClick={remove}>
                <Trash2 size={16} aria-hidden="true" />
                Delete
              </button>
            )}
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving && <Spinner label="Saving" />}
              {mine ? 'Update review' : 'Post review'}
            </button>
          </div>
        </form>
      ) : (
        <Banner action={<Link to="/login" className="btn btn-outline btn-sm">Sign in</Link>}>Sign in to rate this store.</Banner>
      )}

      {error ? (
        <ErrorState message={error} on_retry={() => set_attempt(value => value + 1)} />
      ) : !reviews ? (
        <Skeleton height="5rem" />
      ) : reviews.length === 0 ? (
        <EmptyState icon={<MessageSquare size={52} strokeWidth={1.5} />} title="No reviews yet" message="Be the first to share how this store was." />
      ) : (
        <ul className="review-list">
          {reviews.map(review => (
            <li key={review.id} className="review-card">
              <div className="review-body">
                <div className="review-head">
                  <strong>{review.userName}</strong>
                  <span className="review-date">{format_date(review.createdAt)}</span>
                </div>
                <p className={review.comment ? '' : 'review-empty'}>{review.comment || 'No comment'}</p>
              </div>
              <div className="review-rating"><Stars value={review.rating} size={16} /></div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export function StorePage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = use_auth();
  const toast = use_toast();
  const { origin, locating, from_gps, from_map } = use_origin();
  const [store, set_store] = useState<Store | null>(null);
  const [error, set_error] = useState<{ message: string; not_found: boolean } | null>(null);
  const [attempt, set_attempt] = useState(0);
  const [show_route, set_show_route] = useState(false);
  const [route, set_route] = useState<RouteResult | null>(null);
  const [mode, set_mode] = useState<TravelMode>('drive');
  const [optimize, set_optimize] = useState<Optimize>('distance');
  const [nearby, set_nearby] = useState<Store[]>([]);

  use_document_title(store?.name ?? 'Store');

  useEffect(() => {
    set_store(null);
    set_error(null);
    set_show_route(false);
    http
      .get<{ data: Store }>(`/stores/${id}`)
      .then(result => set_store(result.data))
      .catch(failure => set_error({ message: error_message(failure), not_found: failure instanceof ApiError && failure.status === 404 }));
    http.get<{ data: Store[] }>(`/stores/${id}/nearby`).then(result => set_nearby(result.data)).catch(() => set_nearby([]));
  }, [id, attempt, user?.id]);

  const reload_store = () => http.get<{ data: Store }>(`/stores/${id}`).then(result => set_store(result.data)).catch(() => undefined);

  const toggle_favorite = async () => {
    if (!store) return;
    if (!user) {
      toast.info('Sign in to save stores.');
      return navigate('/login', { state: { from: `/store/${store.id}` } });
    }
    const next = !store.isFavorite;
    set_store({ ...store, isFavorite: next });
    try {
      if (next) await http.put(`/favorites/${store.id}`);
      else await http.delete(`/favorites/${store.id}`);
    } catch (failure) {
      set_store({ ...store, isFavorite: !next });
      toast.error(error_message(failure));
    }
  };

  const markers: Marker[] = store ? [{ id: store.id, name: store.name, lat: store.coordinates.lat, lng: store.coordinates.lng, storeType: store.storeType, isOpen: store.isOpen, averageRating: store.averageRating }] : [];
  const today = today_key();

  if (error) {
    return (
      <>
        <div className="container page">
          {error.not_found ? (
            <EmptyState icon={<StoreIcon size={52} strokeWidth={1.5} />} title="Store not found" message="This store may have been removed or hidden." action={<Link to="/" className="btn btn-primary">Back to all stores</Link>} />
          ) : (
            <ErrorState message={error.message} on_retry={() => set_attempt(value => value + 1)} />
          )}
        </div>
        <SiteFooter />
      </>
    );
  }

  if (!store) {
    return (
      <div className="container page store-page" aria-busy="true">
        <Skeleton height="14rem" radius="16px" />
        <div className="skeleton-gap" />
        <Skeleton width="40%" height="2rem" />
        <div className="skeleton-gap" />
        <Skeleton height="10rem" />
      </div>
    );
  }

  return (
    <>
      <div className="container page store-page">
        <Link to="/" className="back-link">
          <ArrowLeft size={16} aria-hidden="true" />
          All stores
        </Link>

        <header className="store-hero card">
          <div className="store-hero-media">{store.imageUrl ? <img src={store.imageUrl} alt={`${store.name} storefront`} /> : <StoreTypeIcon type={store.storeType} size={64} />}</div>
          <div className="store-hero-body">
            <div className="store-hero-badges">
              <span className="badge badge-info"><StoreTypeIcon type={store.storeType} size={12} />{STORE_TYPE_LABELS[store.storeType]}</span>
              {store.isVerified && <span className="badge badge-success"><BadgeCheck size={12} aria-hidden="true" />Verified</span>}
              {store.coldChain && <span className="badge badge-info"><Snowflake size={12} aria-hidden="true" />Cold chain</span>}
              {!store.isActive && <span className="badge badge-error">Hidden from buyers</span>}
            </div>
            <h1 className="store-title">{store.name}</h1>
            <div className="store-hero-meta">
              <span className="store-card-rating"><Stars value={store.averageRating} /> {store.reviewCount === 0 ? 'No ratings yet' : `${store.averageRating.toFixed(1)} (${store.reviewCount})`}</span>
              <span className={`open-state ${store.isOpen ? 'open-state-open' : 'open-state-closed'}`}><span className="open-dot" aria-hidden="true" />{store.openLabel}</span>
              <span className="store-hero-price">{PRICE_LABELS[store.priceLevel]} prices</span>
            </div>
            <p className="store-card-address"><MapPin size={14} aria-hidden="true" /><span>{format_address(store.address)}</span></p>
            {store.description && <p className="store-description">{store.description}</p>}
            <div className="store-hero-actions">
              <button type="button" className="btn btn-route" onClick={() => { set_show_route(true); window.setTimeout(() => document.getElementById('directions')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50); }}>
                <Route size={18} aria-hidden="true" />
                Get directions
              </button>
              <button type="button" className="btn btn-outline" aria-pressed={Boolean(store.isFavorite)} onClick={toggle_favorite}>
                <Heart size={18} aria-hidden="true" fill={store.isFavorite ? 'currentColor' : 'none'} />
                {store.isFavorite ? 'Saved' : 'Save store'}
              </button>
              {store.phone && (
                <a className="btn btn-outline" href={`tel:${store.phone.replace(/[^+\d]/g, '')}`}>
                  <Phone size={18} aria-hidden="true" />
                  Call
                </a>
              )}
              {store.website && (
                <a className="btn btn-outline" href={store.website} target="_blank" rel="noopener noreferrer">
                  <Globe size={18} aria-hidden="true" />
                  Website
                </a>
              )}
            </div>
          </div>
        </header>

        <div className="store-layout">
          <div className="store-main">
            <section id="directions" className="card card-pad store-section" aria-labelledby="directions_title">
              <h2 id="directions_title">Directions</h2>
              {!origin ? (
                <div className="origin-empty origin-empty-wide">
                  <button type="button" className="btn btn-route" onClick={() => { from_gps(); set_show_route(true); }} disabled={locating}>
                    {locating ? <Spinner label="Locating" /> : <Crosshair size={18} aria-hidden="true" />}
                    {locating ? 'Locating' : 'Use my location'}
                  </button>
                  <div className="origin-or" role="separator" aria-label="or"><span>or</span></div>
                  <p className="origin-hint">Click the map to set your location</p>
                </div>
              ) : null}
              {(show_route || origin) && origin && (
                <RoutePanel store_id={store.id} origin={origin} mode={mode} optimize={optimize} on_mode={set_mode} on_optimize={set_optimize} on_route={set_route} />
              )}
              <div className="store-map-frame">
                <StoreMap markers={markers} selected_id={store.id} origin={origin} route={route} on_pick_origin={from_map} fit_key={store.id} default_center={[store.coordinates.lat, store.coordinates.lng]} label={`Map showing ${store.name}. Click to set your starting point.`} scroll_zoom={false} />
              </div>
            </section>
            <ProductsSection store={store} />
            <ReviewsSection store={store} on_changed={reload_store} />
          </div>

          <aside className="store-side">
            <section className="card card-pad">
              <h2 className="side-title"><Clock size={18} aria-hidden="true" />Opening hours</h2>
              <ul className="hours-table">
                {DAY_KEYS.map(day => (
                  <li key={day} className={day === today ? 'hours-today' : ''}>
                    <span>{DAY_LABELS[day]}</span>
                    <span>{store.hours[day] ? `${store.hours[day]!.open} to ${store.hours[day]!.close}` : 'Closed'}</span>
                  </li>
                ))}
              </ul>
            </section>
            <section className="card card-pad">
              <h2 className="side-title">Good to know</h2>
              <ul className="facts-list">
                <li><Truck size={16} aria-hidden="true" />{store.offersDelivery ? 'Offers delivery' : 'No delivery'}</li>
                <li><ShoppingBag size={16} aria-hidden="true" />{store.offersPickup ? 'Pickup available' : 'No pickup'}</li>
                <li><Snowflake size={16} aria-hidden="true" />{store.coldChain ? 'Cold chain kept from supplier to shelf' : 'Cold chain not confirmed'}</li>
                <li><StoreIcon size={16} aria-hidden="true" />{store.productCount ?? 0} frozen products listed</li>
              </ul>
            </section>
            {nearby.length > 0 && (
              <section className="card card-pad">
                <h2 className="side-title">Other stores nearby</h2>
                <ul className="nearby-list">
                  {nearby.map(item => (
                    <li key={item.id}>
                      <Link to={`/store/${item.id}`} title={item.name}>{item.name}</Link>
                      <span>{item.straightM !== undefined && item.straightM !== null ? `${item.straightM < 950 ? `${Math.round((item.straightM ?? 0) / 10) * 10} m` : `${((item.straightM ?? 0) / 1000).toFixed(1)} km`} away` : ''}</span>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </aside>
        </div>
      </div>
      <SiteFooter />
    </>
  );
}
