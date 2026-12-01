import { randomUUID } from 'node:crypto';
import { transaction } from './database.js';
import { add_days, today_iso } from './dates.js';
import { count_rows, insert_batch, insert_brand, insert_category, insert_product } from './queries.js';

interface ProductPlan {
  name: string;
  form: string;
  pack_size_g: number;
  price_php: number;
  shelf_life_days: number;
  allergens: string;
  ingredients: string;
  nutrition: [number, number, number, number];
  description: string;
}

interface BrandPlan {
  name: string;
  origin: string;
  founded: number;
  description: string;
  products: ProductPlan[];
}

interface CategoryPlan {
  name: string;
  description: string;
  brands: BrandPlan[];
}

const locations = ['freezer a1', 'freezer a2', 'freezer b1', 'freezer b3', 'chest unit 2', 'cold room'];

const plans: CategoryPlan[] = [
  {
    name: 'Meat and Poultry',
    description: 'Frozen cuts, nuggets and processed meats kept at minus 18 degrees.',
    brands: [
      {
        name: 'Polar Farms', origin: 'Batangas, Philippines', founded: 1994,
        description: 'Family poultry farm that freezes its chicken within hours of processing.',
        products: [
          { name: 'Whole Chicken', form: 'whole', pack_size_g: 1200, price_php: 235, shelf_life_days: 365, allergens: '', ingredients: 'Chicken', nutrition: [239, 27, 14, 0], description: 'Cleaned whole chicken, ready to roast or boil.' },
          { name: 'Chicken Nuggets', form: 'breaded', pack_size_g: 500, price_php: 189, shelf_life_days: 270, allergens: 'wheat, egg', ingredients: 'Chicken, wheat flour, vegetable oil, salt', nutrition: [296, 15, 18, 19], description: 'Crispy breaded nuggets, bake or fry from frozen.' },
          { name: 'Chicken Wings', form: 'cut', pack_size_g: 1000, price_php: 265, shelf_life_days: 300, allergens: '', ingredients: 'Chicken wings', nutrition: [203, 30, 8, 0], description: 'Party wings, plain and unseasoned.' },
        ],
      },
      {
        name: 'Iron Grill', origin: 'Cebu, Philippines', founded: 2003,
        description: 'Processed pork and beef products made for quick home cooking.',
        products: [
          { name: 'Beef Tapa', form: 'marinated', pack_size_g: 250, price_php: 165, shelf_life_days: 180, allergens: 'soy', ingredients: 'Beef, soy sauce, sugar, garlic, pepper', nutrition: [190, 22, 8, 6], description: 'Sweet and savory sliced beef for breakfast plates.' },
          { name: 'Pork Longganisa', form: 'sausage', pack_size_g: 360, price_php: 129, shelf_life_days: 180, allergens: '', ingredients: 'Pork, garlic, sugar, vinegar, salt', nutrition: [310, 14, 26, 6], description: 'Native sweet sausages, six pieces per pack.' },
          { name: 'Beef Burger Patties', form: 'patty', pack_size_g: 540, price_php: 215, shelf_life_days: 240, allergens: '', ingredients: 'Beef, salt, pepper, onion', nutrition: [254, 17, 20, 1], description: 'Pre-shaped patties, ten pieces per pack.' },
        ],
      },
    ],
  },
  {
    name: 'Seafood',
    description: 'Fish, shrimp and shellfish frozen at sea or at the farm.',
    brands: [
      {
        name: 'Blue Tide', origin: 'General Santos, Philippines', founded: 1988,
        description: 'Tuna and fish processor with its own cold storage near the port.',
        products: [
          { name: 'Tuna Steak', form: 'fillet', pack_size_g: 400, price_php: 340, shelf_life_days: 365, allergens: 'fish', ingredients: 'Yellowfin tuna', nutrition: [144, 23, 5, 0], description: 'Thick tuna steaks, vacuum sealed.' },
          { name: 'Bangus Boneless', form: 'fillet', pack_size_g: 450, price_php: 195, shelf_life_days: 240, allergens: 'fish', ingredients: 'Milkfish, salt', nutrition: [190, 21, 11, 0], description: 'Boneless milkfish, cleaned and ready to fry.' },
        ],
      },
      {
        name: 'Coral Catch', origin: 'Iloilo, Philippines', founded: 2009,
        description: 'Shrimp and squid from farms in Western Visayas.',
        products: [
          { name: 'Peeled Shrimp', form: 'peeled', pack_size_g: 500, price_php: 380, shelf_life_days: 365, allergens: 'shellfish', ingredients: 'Shrimp', nutrition: [85, 20, 1, 0], description: 'Peeled and deveined shrimp.' },
          { name: 'Squid Rings', form: 'cut', pack_size_g: 300, price_php: 175, shelf_life_days: 270, allergens: 'shellfish', ingredients: 'Squid', nutrition: [92, 16, 1, 3], description: 'Cleaned squid rings for calamares.' },
        ],
      },
    ],
  },
  {
    name: 'Vegetables and Fruit',
    description: 'Garden produce frozen at peak ripeness.',
    brands: [
      {
        name: 'Green Valley', origin: 'Benguet, Philippines', founded: 1999,
        description: 'Highland growers that blanch and freeze within a day of harvest.',
        products: [
          { name: 'Mixed Vegetables', form: 'diced', pack_size_g: 500, price_php: 98, shelf_life_days: 540, allergens: '', ingredients: 'Carrots, corn, green peas, green beans', nutrition: [65, 3, 0, 13], description: 'Four-color mix for fried rice and soups.' },
          { name: 'Sweet Corn Kernels', form: 'loose', pack_size_g: 450, price_php: 85, shelf_life_days: 540, allergens: '', ingredients: 'Sweet corn', nutrition: [86, 3, 1, 19], description: 'Loose kernels, steam or stir fry.' },
          { name: 'Broccoli Florets', form: 'florets', pack_size_g: 400, price_php: 115, shelf_life_days: 450, allergens: '', ingredients: 'Broccoli', nutrition: [34, 3, 0, 7], description: 'Trimmed florets, ready to cook.' },
        ],
      },
      {
        name: 'Berry Lane', origin: 'Davao, Philippines', founded: 2015,
        description: 'Tropical fruit pieces for smoothies and desserts.',
        products: [
          { name: 'Mango Chunks', form: 'chunks', pack_size_g: 500, price_php: 155, shelf_life_days: 365, allergens: '', ingredients: 'Mango', nutrition: [60, 1, 0, 15], description: 'Carabao mango chunks without added sugar.' },
          { name: 'Mixed Berries', form: 'whole', pack_size_g: 350, price_php: 245, shelf_life_days: 365, allergens: '', ingredients: 'Strawberry, blueberry, raspberry', nutrition: [48, 1, 0, 11], description: 'Imported berry blend for smoothies.' },
        ],
      },
    ],
  },
  {
    name: 'Ready Meals',
    description: 'Heat and eat dishes, dumplings and snacks.',
    brands: [
      {
        name: 'Quick Hearth', origin: 'Quezon City, Philippines', founded: 2011,
        description: 'Home style meals packed in single portions.',
        products: [
          { name: 'Chicken Adobo Meal', form: 'tray', pack_size_g: 320, price_php: 135, shelf_life_days: 270, allergens: 'soy', ingredients: 'Chicken, rice, soy sauce, vinegar, garlic', nutrition: [165, 9, 5, 20], description: 'Adobo with steamed rice, microwave in five minutes.' },
          { name: 'Pork Siomai', form: 'dumpling', pack_size_g: 400, price_php: 149, shelf_life_days: 240, allergens: 'wheat, shellfish', ingredients: 'Pork, shrimp, wheat wrapper, onion', nutrition: [210, 11, 11, 17], description: 'Steamed dumplings, twenty pieces.' },
          { name: 'Beef Lasagna', form: 'tray', pack_size_g: 400, price_php: 210, shelf_life_days: 240, allergens: 'wheat, milk', ingredients: 'Pasta, beef, tomato, cheese, milk', nutrition: [150, 8, 6, 15], description: 'Layered pasta with beef and cheese.' },
        ],
      },
      {
        name: 'Crisp Corner', origin: 'Manila, Philippines', founded: 2006,
        description: 'Frozen snacks and sides for the air fryer.',
        products: [
          { name: 'French Fries', form: 'straight cut', pack_size_g: 1000, price_php: 175, shelf_life_days: 540, allergens: '', ingredients: 'Potato, vegetable oil', nutrition: [130, 2, 5, 20], description: 'Straight cut fries, oven or air fryer.' },
          { name: 'Spring Rolls', form: 'rolls', pack_size_g: 450, price_php: 129, shelf_life_days: 270, allergens: 'wheat', ingredients: 'Wheat wrapper, cabbage, carrot, pork', nutrition: [220, 7, 11, 23], description: 'Lumpiang shanghai, thirty pieces.' },
        ],
      },
    ],
  },
  {
    name: 'Desserts',
    description: 'Ice cream, frozen pastry and sweet treats.',
    brands: [
      {
        name: 'Snow Spoon', origin: 'Laguna, Philippines', founded: 2001,
        description: 'Local ice cream maker with tub and bar formats.',
        products: [
          { name: 'Ube Ice Cream', form: 'tub', pack_size_g: 1000, price_php: 195, shelf_life_days: 365, allergens: 'milk', ingredients: 'Milk, cream, sugar, purple yam', nutrition: [207, 3, 11, 24], description: 'Creamy purple yam ice cream in a one liter tub.' },
          { name: 'Mango Ice Bar', form: 'bar', pack_size_g: 360, price_php: 99, shelf_life_days: 365, allergens: 'milk', ingredients: 'Mango, milk, sugar', nutrition: [110, 1, 3, 20], description: 'Six mango bars per box.' },
        ],
      },
    ],
  },
];

export interface SeedSummary {
  categories: number;
  brands: number;
  products: number;
  batches: number;
}

function pick<T>(items: T[], seed: number): T {
  return items[seed % items.length]!;
}

export function seed_sample_data(): SeedSummary | null {
  if (count_rows('categories') > 0) return null;
  const summary: SeedSummary = { categories: 0, brands: 0, products: 0, batches: 0 };
  const today = today_iso();
  let counter = 0;

  transaction(() => {
    for (const plan of plans) {
      const category_id = randomUUID();
      insert_category({ id: category_id, name: plan.name, description: plan.description, image_url: '' });
      summary.categories += 1;

      for (const brand_plan of plan.brands) {
        const brand_id = randomUUID();
        insert_brand({
          id: brand_id, category_id, name: brand_plan.name, origin: brand_plan.origin,
          founded_year: brand_plan.founded, description: brand_plan.description, image_url: '',
        });
        summary.brands += 1;

        for (const product_plan of brand_plan.products) {
          counter += 1;
          const product_id = randomUUID();
          const [calories, protein, fat, carbs] = product_plan.nutrition;
          insert_product({
            id: product_id, brand_id, name: product_plan.name,
            sku: `FA-${String(counter).padStart(4, '0')}`,
            form: product_plan.form, pack_size_g: product_plan.pack_size_g, price_php: product_plan.price_php,
            storage_temp_c: -18, shelf_life_days: product_plan.shelf_life_days,
            allergens: product_plan.allergens, ingredients: product_plan.ingredients,
            calories_kcal: calories, protein_g: protein, fat_g: fat, carbs_g: carbs,
            origin: brand_plan.origin, description: product_plan.description, image_url: '',
          });
          summary.products += 1;

          const offsets = [(counter * 7) % 25 - 6, 40 + (counter * 11) % 80, 150 + (counter * 13) % 160];
          offsets.forEach((days_left, index) => {
            if (index === 0 && counter % 4 === 0) return;
            const expires_on = add_days(today, days_left);
            const received_on = add_days(expires_on, -Math.min(product_plan.shelf_life_days, 300));
            insert_batch({
              id: randomUUID(), product_id,
              lot_code: `L${String(counter).padStart(2, '0')}-${String(index + 1).padStart(2, '0')}`,
              received_on: received_on > today ? today : received_on,
              expires_on,
              quantity: 6 + ((counter * 5 + index * 9) % 54),
              location: pick(locations, counter + index),
            });
            summary.batches += 1;
          });
        }
      }
    }
  });
  return summary;
}
