import { Beef, Carrot, Drumstick, Fish, IceCreamCone, Leaf, Pizza, Sandwich, Snowflake, Soup, UtensilsCrossed, Store, ShoppingBasket, ShoppingCart, Warehouse, Candy, type LucideProps } from 'lucide-react';
import type { ComponentType } from 'react';

const CATEGORY_ICONS: Record<string, ComponentType<LucideProps>> = {
  ice_cream: IceCreamCone,
  beef: Beef,
  drumstick: Drumstick,
  fish: Fish,
  carrot: Carrot,
  soup: Soup,
  dumpling: UtensilsCrossed,
  pizza: Pizza,
  sandwich: Sandwich,
  leaf: Leaf,
  snowflake: Snowflake,
  candy: Candy,
};

export function CategoryIcon({ name, size = 18 }: { name: string; size?: number }) {
  const Icon = CATEGORY_ICONS[name] ?? Snowflake;
  return <Icon size={size} aria-hidden="true" />;
}

export const CATEGORY_ICON_NAMES = Object.keys(CATEGORY_ICONS);

const TYPE_ICONS: Record<string, ComponentType<LucideProps>> = {
  specialty: Snowflake,
  supermarket: ShoppingCart,
  convenience: Store,
  butcher_seafood: Fish,
  wholesale: Warehouse,
  ice_cream: IceCreamCone,
};

export function StoreTypeIcon({ type, size = 18 }: { type: string; size?: number }) {
  const Icon = TYPE_ICONS[type] ?? ShoppingBasket;
  return <Icon size={size} aria-hidden="true" />;
}
