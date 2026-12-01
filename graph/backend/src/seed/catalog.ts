export interface CategorySeed {
  slug: string;
  name: string;
  icon: string;
}

export interface ProductTemplate {
  name: string;
  size: string;
  min: number;
  max: number;
  tags: string[];
}

export const CATEGORIES: CategorySeed[] = [
  { slug: 'ice_cream', name: 'Ice Cream and Desserts', icon: 'ice_cream' },
  { slug: 'meat', name: 'Frozen Meat', icon: 'beef' },
  { slug: 'poultry', name: 'Frozen Chicken and Poultry', icon: 'drumstick' },
  { slug: 'seafood', name: 'Frozen Seafood', icon: 'fish' },
  { slug: 'vegetables', name: 'Vegetables and Fruit', icon: 'carrot' },
  { slug: 'ready_meals', name: 'Ready Meals', icon: 'soup' },
  { slug: 'dumplings', name: 'Dumplings and Dim Sum', icon: 'dumpling' },
  { slug: 'pizza_dough', name: 'Pizza and Dough', icon: 'pizza' },
  { slug: 'fries_snacks', name: 'Fries and Snacks', icon: 'sandwich' },
  { slug: 'plant_based', name: 'Plant-Based', icon: 'leaf' },
];

export const PRODUCTS: Record<string, ProductTemplate[]> = {
  ice_cream: [
    { name: 'Vanilla Ice Cream', size: '1.5 L tub', min: 180, max: 320, tags: ['vegetarian'] },
    { name: 'Chocolate Ice Cream', size: '1.5 L tub', min: 180, max: 320, tags: ['vegetarian'] },
    { name: 'Ube Ice Cream', size: '1 L tub', min: 150, max: 280, tags: ['vegetarian'] },
    { name: 'Mango Sorbet', size: '500 ml', min: 120, max: 220, tags: ['vegan', 'dairy_free', 'gluten_free'] },
    { name: 'Ice Cream Sandwich', size: 'Box of 6', min: 140, max: 260, tags: ['vegetarian'] },
    { name: 'Frozen Yogurt Bars', size: 'Box of 8', min: 160, max: 280, tags: ['vegetarian', 'gluten_free'] },
  ],
  meat: [
    { name: 'Beef Tapa Strips', size: '500 g', min: 220, max: 380, tags: ['halal'] },
    { name: 'Ground Beef', size: '1 kg', min: 380, max: 560, tags: ['halal'] },
    { name: 'Pork Belly Slab', size: '1 kg', min: 340, max: 480, tags: [] },
    { name: 'Longganisa Sausage', size: '12 pcs', min: 130, max: 240, tags: [] },
    { name: 'Beef Cubes for Stew', size: '1 kg', min: 420, max: 620, tags: ['halal'] },
    { name: 'Smoked Bacon', size: '250 g', min: 150, max: 260, tags: [] },
  ],
  poultry: [
    { name: 'Whole Chicken', size: '1.2 kg', min: 210, max: 320, tags: ['halal'] },
    { name: 'Chicken Breast Fillet', size: '1 kg', min: 230, max: 340, tags: ['halal', 'gluten_free'] },
    { name: 'Chicken Wings', size: '1 kg', min: 240, max: 360, tags: ['halal'] },
    { name: 'Chicken Nuggets', size: '500 g', min: 150, max: 260, tags: ['halal'] },
    { name: 'Chicken Thigh Fillet', size: '1 kg', min: 220, max: 320, tags: ['halal', 'gluten_free'] },
  ],
  seafood: [
    { name: 'Peeled Shrimp', size: '500 g', min: 280, max: 460, tags: ['halal', 'gluten_free'] },
    { name: 'Bangus Boneless Belly', size: '2 pcs', min: 200, max: 340, tags: ['halal', 'gluten_free'] },
    { name: 'Squid Rings', size: '500 g', min: 190, max: 320, tags: ['halal'] },
    { name: 'Tilapia Fillet', size: '1 kg', min: 230, max: 360, tags: ['halal', 'gluten_free'] },
    { name: 'Fish Balls', size: '500 g', min: 90, max: 170, tags: ['halal'] },
    { name: 'Salmon Steak', size: '400 g', min: 380, max: 620, tags: ['halal', 'gluten_free'] },
  ],
  vegetables: [
    { name: 'Mixed Vegetables', size: '1 kg bag', min: 110, max: 200, tags: ['vegan', 'gluten_free'] },
    { name: 'Sweet Corn Kernels', size: '500 g', min: 70, max: 140, tags: ['vegan', 'gluten_free'] },
    { name: 'Green Peas', size: '500 g', min: 70, max: 140, tags: ['vegan', 'gluten_free'] },
    { name: 'Broccoli Florets', size: '500 g', min: 90, max: 170, tags: ['vegan', 'gluten_free'] },
    { name: 'Frozen Mango Chunks', size: '500 g', min: 120, max: 220, tags: ['vegan', 'gluten_free'] },
    { name: 'Mixed Berries', size: '500 g', min: 220, max: 380, tags: ['vegan', 'gluten_free'] },
  ],
  ready_meals: [
    { name: 'Chicken Adobo Meal', size: '350 g tray', min: 110, max: 190, tags: ['halal'] },
    { name: 'Beef Lasagna', size: '400 g tray', min: 160, max: 280, tags: [] },
    { name: 'Pancit Canton Meal', size: '300 g tray', min: 90, max: 160, tags: [] },
    { name: 'Vegetable Curry with Rice', size: '350 g tray', min: 120, max: 200, tags: ['vegan'] },
    { name: 'Macaroni and Cheese', size: '300 g tray', min: 110, max: 190, tags: ['vegetarian'] },
  ],
  dumplings: [
    { name: 'Pork Siomai', size: '30 pcs', min: 160, max: 280, tags: [] },
    { name: 'Chicken Dumplings', size: '24 pcs', min: 170, max: 290, tags: ['halal'] },
    { name: 'Shrimp Hakaw', size: '20 pcs', min: 190, max: 320, tags: ['halal'] },
    { name: 'Vegetable Gyoza', size: '20 pcs', min: 150, max: 250, tags: ['vegan'] },
    { name: 'Pork Siopao', size: 'Box of 6', min: 180, max: 300, tags: [] },
  ],
  pizza_dough: [
    { name: 'Margherita Pizza', size: '12 inch', min: 220, max: 380, tags: ['vegetarian'] },
    { name: 'Pepperoni Pizza', size: '12 inch', min: 250, max: 420, tags: [] },
    { name: 'Pizza Dough Balls', size: 'Pack of 4', min: 130, max: 220, tags: ['vegan'] },
    { name: 'Puff Pastry Sheets', size: '2 sheets', min: 140, max: 240, tags: ['vegetarian'] },
    { name: 'Lumpia Wrappers', size: '25 pcs', min: 60, max: 120, tags: ['vegan'] },
  ],
  fries_snacks: [
    { name: 'French Fries', size: '1 kg bag', min: 130, max: 230, tags: ['vegan'] },
    { name: 'Crinkle Cut Fries', size: '1 kg bag', min: 130, max: 230, tags: ['vegan'] },
    { name: 'Cheese Sticks', size: '500 g', min: 160, max: 270, tags: ['vegetarian'] },
    { name: 'Onion Rings', size: '500 g', min: 140, max: 240, tags: ['vegan'] },
    { name: 'Hash Browns', size: '12 pcs', min: 120, max: 210, tags: ['vegan'] },
  ],
  plant_based: [
    { name: 'Plant-Based Burger Patties', size: 'Pack of 4', min: 280, max: 460, tags: ['vegan'] },
    { name: 'Vegan Nuggets', size: '400 g', min: 200, max: 340, tags: ['vegan'] },
    { name: 'Tofu Blocks', size: '400 g', min: 70, max: 130, tags: ['vegan', 'gluten_free'] },
    { name: 'Coconut Ice Cream', size: '500 ml', min: 220, max: 360, tags: ['vegan', 'dairy_free'] },
  ],
};

export const BRANDS = ['Arctic Farms', 'Polar Pantry', 'Northwind', 'Glacier Select', 'Frostline', 'Island Fresh', 'Coolhaven', 'Everchill'];

export const DIETARY_TAGS = ['halal', 'vegan', 'vegetarian', 'gluten_free', 'dairy_free'];

export const STORE_TYPES = ['specialty', 'supermarket', 'convenience', 'butcher_seafood', 'wholesale', 'ice_cream'] as const;

export const TYPE_CATEGORIES: Record<string, { core: string[]; extra: string[] }> = {
  specialty: { core: ['meat', 'poultry', 'seafood', 'vegetables', 'ready_meals', 'dumplings', 'fries_snacks'], extra: ['ice_cream', 'pizza_dough', 'plant_based'] },
  supermarket: { core: ['ice_cream', 'poultry', 'vegetables', 'fries_snacks'], extra: ['meat', 'seafood', 'ready_meals', 'dumplings', 'pizza_dough', 'plant_based'] },
  convenience: { core: ['ice_cream', 'fries_snacks'], extra: ['dumplings', 'ready_meals', 'poultry'] },
  butcher_seafood: { core: ['meat', 'poultry', 'seafood'], extra: ['dumplings'] },
  wholesale: { core: ['meat', 'poultry', 'seafood', 'fries_snacks', 'vegetables'], extra: ['ice_cream', 'ready_meals', 'pizza_dough'] },
  ice_cream: { core: ['ice_cream'], extra: ['plant_based'] },
};

export const OSM_KIND_TO_TYPE: Record<string, string> = {
  frozen_food: 'specialty',
  supermarket: 'supermarket',
  mall: 'supermarket',
  department_store: 'supermarket',
  convenience: 'convenience',
  variety_store: 'convenience',
  general: 'convenience',
  food: 'convenience',
  greengrocer: 'convenience',
  deli: 'convenience',
  butcher: 'butcher_seafood',
  seafood: 'butcher_seafood',
  wholesale: 'wholesale',
  ice_cream: 'ice_cream',
};
