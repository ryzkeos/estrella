export type Role = 'buyer' | 'admin';
export type StoreType = 'specialty' | 'supermarket' | 'convenience' | 'butcher_seafood' | 'wholesale' | 'ice_cream';
export type TravelMode = 'walk' | 'drive';
export type Optimize = 'distance' | 'time';
export type Day = 'mon' | 'tue' | 'wed' | 'thu' | 'fri' | 'sat' | 'sun';
export type DayHours = { open: string; close: string } | null;
export type Hours = Record<Day, DayHours>;

export interface User {
  id: string;
  email: string;
  name: string;
  avatarUrl: string | null;
  phone: string | null;
  role: Role;
  isActive: boolean;
  createdAt: string;
}

export interface Category {
  id: string;
  slug: string;
  name: string;
  icon: string;
  storeCount?: number;
  productCount?: number;
  sortOrder?: number;
}

export interface Product {
  id: string;
  storeId: string;
  categoryId: string;
  categoryName: string | null;
  categorySlug: string | null;
  name: string;
  brand: string | null;
  price: number;
  currency: string;
  sizeLabel: string | null;
  inStock: boolean;
  tags: string[];
}

export interface Store {
  id: string;
  name: string;
  description: string | null;
  storeType: StoreType;
  address: { street: string | null; city: string | null; state: string | null; country: string | null };
  coordinates: { lat: number; lng: number };
  phone: string | null;
  email: string | null;
  website: string | null;
  hours: Hours;
  isOpen: boolean;
  openLabel: string;
  offersDelivery: boolean;
  offersPickup: boolean;
  coldChain: boolean;
  priceLevel: number;
  imageUrl: string | null;
  isActive: boolean;
  isVerified: boolean;
  averageRating: number;
  reviewCount: number;
  createdAt: string;
  updatedAt: string;
  isFavorite?: boolean;
  productCount?: number;
  categories?: Category[];
  ratingDistribution?: Record<number, number>;
  distanceM?: number | null;
  durationS?: number | null;
  straightM?: number | null;
  routed?: boolean;
  matches?: Product[];
  matchCount?: number;
  cheapestMatch?: number | null;
}

export interface Marker {
  id: string;
  name: string;
  lat: number;
  lng: number;
  storeType: StoreType;
  isOpen: boolean;
  averageRating: number;
}

export interface Origin {
  lat: number;
  lng: number;
  source: 'gps' | 'map';
}

export interface SearchResult {
  data: Store[];
  markers: Marker[];
  total: number;
  page: number;
  pages: number;
  pageSize: number;
  sort: string;
  origin: {
    lat: number;
    lng: number;
    status: 'none' | 'routed' | 'no_map_data' | 'out_of_coverage';
    snapLat: number | null;
    snapLng: number | null;
    mode: TravelMode;
    optimize: Optimize;
  } | null;
  unreachable: number;
}

export interface Review {
  id: string;
  rating: number;
  comment: string | null;
  createdAt: string;
  userId: string;
  userName: string;
  userAvatarUrl: string | null;
}

export interface RouteStep {
  instruction: string;
  maneuver: string;
  distanceM: number;
  durationS: number;
  name: string;
  lat: number;
  lng: number;
}

export interface RouteResult {
  mode: TravelMode;
  optimize: Optimize;
  distanceM: number;
  durationS: number;
  roadDistanceM: number;
  straightM: number;
  start: { lat: number; lng: number; snapLat: number; snapLng: number; offsetM: number };
  end: { lat: number; lng: number; snapLat: number; snapLng: number; offsetM: number; name: string };
  geometry: [number, number][];
  steps: RouteStep[];
}

export interface GraphStatus {
  ready: boolean;
  nodes: number;
  segments: number;
  places: number;
  bbox: { south: number; west: number; north: number; east: number } | null;
  files: { file: string; importedAt: string }[];
  pendingFiles: string[];
  folderFiles: string[];
}

export interface Paged<T> {
  data: T[];
  total: number;
  page: number;
  pages: number;
}
