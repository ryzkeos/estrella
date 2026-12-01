import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { AdminHeader } from '../../components/admin/page_header';
import { HoursEditor } from '../../components/admin/hours_editor';
import { ImageUpload } from '../../components/admin/image_upload';
import { LocationPicker } from '../../components/admin/location_picker';
import { ProductsTab } from '../../components/admin/products_tab';
import { use_load } from '../../components/admin/use_load';
import { ErrorState, Skeleton, Spinner } from '../../components/ui/feedback';
import { TextArea, TextField } from '../../components/ui/field';
import { Select } from '../../components/ui/select';
import { Switch } from '../../components/ui/switch';
import { use_toast } from '../../context/toast_context';
import { ApiError, error_message, http } from '../../lib/api';
import { PRICE_LABELS, STORE_TYPE_LABELS } from '../../lib/format';
import { use_document_title } from '../../lib/hooks';
import type { GraphStatus, Hours, Store } from '../../lib/types';

interface FormState {
  name: string;
  description: string;
  store_type: string;
  street: string;
  city: string;
  state: string;
  country: string;
  phone: string;
  email: string;
  website: string;
  price_level: string;
  offers_delivery: boolean;
  offers_pickup: boolean;
  cold_chain: boolean;
  is_verified: boolean;
  is_active: boolean;
  hours: Hours;
  lat: string;
  lng: string;
}

const EMPTY_HOURS: Hours = {
  mon: { open: '08:00', close: '20:00' },
  tue: { open: '08:00', close: '20:00' },
  wed: { open: '08:00', close: '20:00' },
  thu: { open: '08:00', close: '20:00' },
  fri: { open: '08:00', close: '20:00' },
  sat: { open: '08:00', close: '20:00' },
  sun: null,
};

const EMPTY_FORM: FormState = {
  name: '',
  description: '',
  store_type: 'specialty',
  street: '',
  city: '',
  state: '',
  country: '',
  phone: '',
  email: '',
  website: '',
  price_level: '2',
  offers_delivery: false,
  offers_pickup: true,
  cold_chain: false,
  is_verified: false,
  is_active: true,
  hours: EMPTY_HOURS,
  lat: '',
  lng: '',
};

const TYPE_OPTIONS = Object.entries(STORE_TYPE_LABELS).map(([value, label]) => ({ value, label }));
const PRICE_OPTIONS = Object.entries(PRICE_LABELS).map(([value, label]) => ({ value, label }));
const DEFAULT_CENTER: [number, number] = [14.6, 121.0];

function from_store(store: Store): FormState {
  return {
    name: store.name,
    description: store.description ?? '',
    store_type: store.storeType,
    street: store.address.street ?? '',
    city: store.address.city ?? '',
    state: store.address.state ?? '',
    country: store.address.country ?? '',
    phone: store.phone ?? '',
    email: store.email ?? '',
    website: store.website ?? '',
    price_level: String(store.priceLevel),
    offers_delivery: store.offersDelivery,
    offers_pickup: store.offersPickup,
    cold_chain: store.coldChain,
    is_verified: store.isVerified,
    is_active: store.isActive,
    hours: store.hours,
    lat: String(store.coordinates.lat),
    lng: String(store.coordinates.lng),
  };
}

const to_number = (value: string) => (value.trim() === '' ? NaN : Number(value));

function StoreForm({ store_id, initial, on_saved }: { store_id: string | null; initial: Store | null; on_saved: (id: string) => void }) {
  const toast = use_toast();
  const [form, set_form] = useState<FormState>(initial ? from_store(initial) : EMPTY_FORM);
  const [errors, set_errors] = useState<Record<string, string>>({});
  const [saving, set_saving] = useState(false);
  const [image_file, set_image_file] = useState<File | null>(null);
  const [image_removed, set_image_removed] = useState(false);
  const [center, set_center] = useState<[number, number]>(DEFAULT_CENTER);

  const set_field = <K extends keyof FormState>(key: K, value: FormState[K]) => set_form(current => ({ ...current, [key]: value }));

  useEffect(() => {
    if (initial) return;
    http
      .get<GraphStatus>('/graph/status')
      .then(status => status.bbox && set_center([(status.bbox.south + status.bbox.north) / 2, (status.bbox.west + status.bbox.east) / 2]))
      .catch(() => undefined);
  }, [initial]);

  const lat = to_number(form.lat);
  const lng = to_number(form.lng);
  const has_point = !Number.isNaN(lat) && !Number.isNaN(lng);

  const validate = () => {
    const next: Record<string, string> = {};
    if (form.name.trim().length < 2) next.name = 'Name must be at least 2 characters';
    if (Number.isNaN(lat) || lat < -90 || lat > 90) next['coordinates.lat'] = 'Enter a latitude between -90 and 90';
    if (Number.isNaN(lng) || lng < -180 || lng > 180) next['coordinates.lng'] = 'Enter a longitude between -180 and 180';
    if (form.email.trim() && !/^\S+@\S+\.\S+$/.test(form.email.trim())) next.email = 'Enter a valid email address';
    if (form.website.trim() && !/^https?:\/\/\S+$/i.test(form.website.trim())) next.website = 'Enter a full link starting with https://';
    return next;
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (saving) return;
    const found = validate();
    set_errors(found);
    if (Object.keys(found).length > 0) {
      toast.error('Fix the highlighted fields and try again');
      return;
    }
    set_saving(true);
    const body = {
      name: form.name.trim(),
      description: form.description.trim() || null,
      storeType: form.store_type,
      address: { street: form.street.trim() || null, city: form.city.trim() || null, state: form.state.trim() || null, country: form.country.trim() || null },
      coordinates: { lat, lng },
      phone: form.phone.trim() || null,
      email: form.email.trim() || null,
      website: form.website.trim() || null,
      hours: form.hours,
      offersDelivery: form.offers_delivery,
      offersPickup: form.offers_pickup,
      coldChain: form.cold_chain,
      priceLevel: Number(form.price_level),
      isActive: form.is_active,
      isVerified: form.is_verified,
    };
    let saved_id = store_id;
    try {
      if (store_id) await http.patch(`/admin/stores/${store_id}`, body);
      else saved_id = (await http.post<{ data: Store }>('/admin/stores', body)).data.id;
    } catch (err) {
      if (err instanceof ApiError && err.details) set_errors(err.details);
      toast.error(error_message(err));
      set_saving(false);
      return;
    }
    try {
      if (saved_id && image_file) await http.upload(`/admin/stores/${saved_id}/image`, 'image', image_file);
      else if (saved_id && image_removed && initial?.imageUrl) await http.delete(`/admin/stores/${saved_id}/image`);
      toast.success(store_id ? 'Store saved' : 'Store created');
      set_image_file(null);
      set_image_removed(false);
      set_saving(false);
      on_saved(saved_id!);
    } catch (err) {
      set_errors(current => ({ ...current, image: error_message(err) }));
      toast.error(`The store was saved but the image failed: ${error_message(err)}`);
      set_saving(false);
      if (!store_id && saved_id) on_saved(saved_id);
    }
  };

  const pick = (new_lat: number, new_lng: number) => {
    set_form(current => ({ ...current, lat: new_lat.toFixed(6), lng: new_lng.toFixed(6) }));
    set_errors(current => ({ ...current, 'coordinates.lat': '', 'coordinates.lng': '' }));
  };

  return (
    <form onSubmit={submit} noValidate className="store-form">
      <section className="card card-pad form-section">
        <h2 className="admin-section-title">Basics</h2>
        <div className="form-grid">
          <TextField label="Store name" value={form.name} onChange={event => set_field('name', event.target.value)} error={errors.name} maxLength={120} wrapper_class="span-all" />
          <Select label="Store type" value={form.store_type} options={TYPE_OPTIONS} on_change={value => set_field('store_type', value)} error={errors.storeType} />
          <Select label="Price level" value={form.price_level} options={PRICE_OPTIONS} on_change={value => set_field('price_level', value)} error={errors.priceLevel} />
          <TextArea label="Description" value={form.description} onChange={event => set_field('description', event.target.value)} error={errors.description} maxLength={1000} wrapper_class="span-all" />
        </div>
      </section>

      <section className="card card-pad form-section">
        <h2 className="admin-section-title">Contact and address</h2>
        <div className="form-grid">
          <TextField label="Street" value={form.street} onChange={event => set_field('street', event.target.value)} error={errors['address.street']} wrapper_class="span-all" />
          <TextField label="City" value={form.city} onChange={event => set_field('city', event.target.value)} error={errors['address.city']} />
          <TextField label="State or province" value={form.state} onChange={event => set_field('state', event.target.value)} error={errors['address.state']} />
          <TextField label="Country" value={form.country} onChange={event => set_field('country', event.target.value)} error={errors['address.country']} />
          <TextField label="Phone" type="tel" value={form.phone} onChange={event => set_field('phone', event.target.value)} error={errors.phone} />
          <TextField label="Email" type="email" value={form.email} onChange={event => set_field('email', event.target.value)} error={errors.email} />
          <TextField label="Website" type="url" value={form.website} onChange={event => set_field('website', event.target.value)} error={errors.website} />
        </div>
      </section>

      <section className="card card-pad form-section">
        <h2 className="admin-section-title">Location</h2>
        <p className="admin-muted">Click the map or drag the pin. Distances use the nearest road to this point.</p>
        <LocationPicker lat={has_point ? lat : null} lng={has_point ? lng : null} center={center} on_change={pick} />
        <div className="form-grid">
          <TextField label="Latitude" type="number" step="any" value={form.lat} onChange={event => set_field('lat', event.target.value)} error={errors['coordinates.lat']} />
          <TextField label="Longitude" type="number" step="any" value={form.lng} onChange={event => set_field('lng', event.target.value)} error={errors['coordinates.lng']} />
        </div>
      </section>

      <section className="card card-pad form-section">
        <h2 className="admin-section-title">Opening hours</h2>
        <HoursEditor hours={form.hours} on_change={hours => set_field('hours', hours)} />
      </section>

      <section className="card card-pad form-section">
        <h2 className="admin-section-title">Options</h2>
        <div className="switch-grid">
          <Switch label="Offers delivery" checked={form.offers_delivery} on_change={value => set_field('offers_delivery', value)} />
          <Switch label="Offers pickup" checked={form.offers_pickup} on_change={value => set_field('offers_pickup', value)} />
          <Switch label="Cold chain certified" checked={form.cold_chain} on_change={value => set_field('cold_chain', value)} />
          <Switch label="Verified store" checked={form.is_verified} on_change={value => set_field('is_verified', value)} />
          <Switch label="Visible to buyers" checked={form.is_active} on_change={value => set_field('is_active', value)} />
        </div>
      </section>

      <section className="card card-pad form-section">
        <h2 className="admin-section-title">Cover image</h2>
        <ImageUpload current_url={initial?.imageUrl ?? null} file={image_file} removed={image_removed} on_file={set_image_file} on_remove={() => set_image_removed(true)} error={errors.image} />
      </section>

      <div className="form-actions form-actions-sticky">
        <Link to="/admin/stores" className="btn btn-outline">
          Cancel
        </Link>
        <button type="submit" className="btn btn-primary" disabled={saving}>
          {saving && <Spinner label="Saving" />}
          {saving ? 'Saving' : store_id ? 'Save changes' : 'Create store'}
        </button>
      </div>
    </form>
  );
}

export default function StoreFormPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [tab, set_tab] = useState<'details' | 'products'>('details');
  const { data, loading, error, reload } = use_load(signal => (id ? http.get<{ data: Store }>(`/stores/${id}`, signal) : Promise.resolve(null)), [id]);
  use_document_title(id ? 'Edit store' : 'Add store');

  const store = data?.data ?? null;

  return (
    <>
      <AdminHeader
        title={id ? (store ? store.name : 'Edit store') : 'Add store'}
        subtitle={id ? 'Update details, hours and the products on sale.' : 'Create a store by hand. Add products after saving.'}
        actions={
          <Link to="/admin/stores" className="btn btn-outline">
            <ArrowLeft size={18} aria-hidden="true" />
            All stores
          </Link>
        }
      />
      {id && (
        <div className="tabs admin-tabs" role="tablist" aria-label="Store sections">
          <button type="button" role="tab" className="tab" aria-selected={tab === 'details'} onClick={() => set_tab('details')}>
            Details
          </button>
          <button type="button" role="tab" className="tab" aria-selected={tab === 'products'} onClick={() => set_tab('products')}>
            Products
          </button>
        </div>
      )}
      {id && error ? (
        <ErrorState message={error} on_retry={reload} />
      ) : id && loading && !store ? (
        <div className="card card-pad">
          <Skeleton height="2rem" width="40%" />
          <div className="skeleton-gap" />
          <Skeleton height="12rem" />
        </div>
      ) : id && tab === 'products' ? (
        <ProductsTab store_id={id} />
      ) : (
        <StoreForm
          key={store?.updatedAt ?? 'new'}
          store_id={id ?? null}
          initial={store}
          on_saved={saved_id => {
            if (id) reload();
            else navigate(`/admin/stores/${saved_id}`, { replace: true });
          }}
        />
      )}
    </>
  );
}
