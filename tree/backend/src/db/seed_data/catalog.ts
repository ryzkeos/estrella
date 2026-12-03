export interface VariantSeed {
  name: string;
  description: string;
  per100: [kcal: number, protein: number, fat: number, carbs: number, sodium: number];
  serving: number;
  cook: string | null;
  minutes: number | null;
  shelf: number;
  allergens: string[];
  ingredients: string;
  origin: string;
  price_kg: number;
  packs: number[];
  temp?: number;
}

export interface BrandSeed {
  name: string;
  variants: VariantSeed[];
}

export interface TypeSeed {
  name: string;
  description: string;
  brands: BrandSeed[];
}

export interface SubcategorySeed {
  name: string;
  description: string;
  types: TypeSeed[];
}

export interface CategorySeed {
  name: string;
  description: string;
  icon: string;
  subcategories: SubcategorySeed[];
}

export function pack_label(grams: number): string {
  if (grams < 1000) return `${grams} g`;
  return `${(grams / 1000).toFixed(2).replace(/\.?0+$/, "")} kg`;
}

export function product_label(brand: string, variant: string, type: string, grams: number): string {
  return `${brand} ${variant} ${type}, ${pack_label(grams)}`;
}

const v = (
  name: string,
  description: string,
  per100: VariantSeed["per100"],
  serving: number,
  cook: string | null,
  minutes: number | null,
  shelf: number,
  allergens: string[],
  ingredients: string,
  origin: string,
  price_kg: number,
  packs: number[],
  temp?: number,
): VariantSeed => ({ name, description, per100, serving, cook, minutes, shelf, allergens, ingredients, origin, price_kg, packs, temp });

export const catalog: CategorySeed[] = [
  {
    name: "Meat and Poultry",
    description: "Chicken, beef and pork that go from the freezer to the pan.",
    icon: "meat",
    subcategories: [
      {
        name: "Chicken",
        description: "Breaded nuggets, wings and other poultry favorites.",
        types: [
          {
            name: "Chicken Nuggets",
            description: "Bite sized breaded chicken, crisp after baking.",
            brands: [
              {
                name: "Arctic Farms",
                variants: [
                  v("Original", "Golden breaded chicken bites with a mild seasoning.", [250, 14, 14, 17, 520], 100, "Oven bake", 15, 12, ["Wheat", "Soy"], "Chicken meat, wheat flour, vegetable oil, salt, spices", "Philippines", 360, [500, 1000]),
                  v("Spicy", "The original bite with a chili kick.", [255, 14, 15, 17, 560], 100, "Oven bake", 15, 12, ["Wheat", "Soy"], "Chicken meat, wheat flour, vegetable oil, chili, salt", "Philippines", 380, [500]),
                ],
              },
              {
                name: "Glacier Kitchen",
                variants: [v("Cheesy", "Chicken bites with a melted cheese center.", [262, 13, 15, 18, 560], 100, "Air fry", 12, 10, ["Milk", "Wheat"], "Chicken meat, cheese, wheat flour, vegetable oil", "Philippines", 420, [450])],
              },
            ],
          },
          {
            name: "Chicken Wings",
            description: "Party wings that are cooked straight from frozen.",
            brands: [
              {
                name: "Polar Select",
                variants: [
                  v("Buffalo", "Tangy buffalo coated wings.", [215, 17, 15, 3, 480], 120, "Air fry", 20, 12, [], "Chicken wings, vinegar, chili, salt, spices", "Philippines", 340, [800, 1500]),
                  v("Honey Garlic", "Sweet and savory glaze with garlic.", [230, 16, 13, 9, 520], 120, "Air fry", 20, 12, ["Soy"], "Chicken wings, honey, garlic, soy sauce", "Philippines", 360, [800]),
                ],
              },
            ],
          },
        ],
      },
      {
        name: "Beef",
        description: "Burger patties and thin sliced beef.",
        types: [
          {
            name: "Beef Patties",
            description: "Quarter pound style patties for burgers.",
            brands: [
              {
                name: "Arctic Farms",
                variants: [
                  v("Classic", "Plain seasoned beef patties.", [250, 17, 20, 1, 75], 113, "Pan fry", 10, 12, [], "Beef, salt, pepper", "Australia", 520, [454, 908]),
                  v("Cheese Stuffed", "Patties filled with cheddar.", [270, 16, 21, 3, 330], 113, "Pan fry", 12, 9, ["Milk"], "Beef, cheddar cheese, salt, pepper", "Australia", 560, [454]),
                ],
              },
            ],
          },
          {
            name: "Sliced Beef",
            description: "Thin slices for hot pot and rice bowls.",
            brands: [{ name: "Polar Select", variants: [v("Premium", "Marbled slices that cook in minutes.", [180, 20, 11, 0, 60], 100, "Boil", 3, 12, [], "Beef", "Australia", 880, [250, 500])] }],
          },
        ],
      },
      {
        name: "Pork",
        description: "Sausages ready for breakfast.",
        types: [
          {
            name: "Pork Sausages",
            description: "Seasoned pork sausages.",
            brands: [
              { name: "Glacier Kitchen", variants: [v("Garlic Longganisa", "Sweet and garlicky local style sausage.", [310, 13, 26, 6, 780], 80, "Pan fry", 12, 9, [], "Pork, garlic, sugar, vinegar, salt", "Philippines", 380, [500])] },
              { name: "Snowpeak Fresh", variants: [v("Breakfast", "Mild sage seasoned breakfast links.", [295, 12, 25, 3, 700], 80, "Pan fry", 10, 9, [], "Pork, sage, salt, pepper", "Philippines", 420, [340, 680])] },
            ],
          },
        ],
      },
    ],
  },
  {
    name: "Seafood",
    description: "Fish and shrimp that are frozen at the catch.",
    icon: "fish",
    subcategories: [
      {
        name: "Fish",
        description: "Fillets and crispy fish fingers.",
        types: [
          {
            name: "Fish Fillets",
            description: "Boneless fillets, individually frozen.",
            brands: [
              {
                name: "Northern Catch",
                variants: [
                  v("Tilapia", "Mild white fish, easy to pan fry.", [96, 20, 1.7, 0, 52], 120, "Pan fry", 8, 12, ["Fish"], "Tilapia", "Philippines", 290, [500, 1000]),
                  v("Salmon", "Rich salmon fillets with skin on.", [208, 20, 13, 0, 59], 120, "Pan fry", 10, 12, ["Fish"], "Atlantic salmon", "Norway", 1100, [300, 600]),
                ],
              },
            ],
          },
          {
            name: "Fish Fingers",
            description: "Breaded fish sticks for the oven.",
            brands: [{ name: "Snowpeak Fresh", variants: [v("Crispy Breaded", "Crunchy golden coating.", [230, 12, 11, 21, 450], 90, "Oven bake", 15, 12, ["Fish", "Wheat"], "White fish, wheat flour, vegetable oil, salt", "Vietnam", 450, [400])] }],
          },
        ],
      },
      {
        name: "Shrimp and Prawns",
        description: "Peeled and ready to cook shrimp.",
        types: [
          {
            name: "Peeled Shrimp",
            description: "Peeled and deveined shrimp.",
            brands: [
              { name: "Northern Catch", variants: [v("Raw", "Raw tail on shrimp for any recipe.", [85, 18, 1, 0, 120], 100, "Boil", 4, 12, ["Shellfish"], "Shrimp", "Philippines", 900, [250, 500])] },
              { name: "Polar Select", variants: [v("Garlic Butter", "Pre-seasoned in garlic butter.", [110, 16, 4, 2, 380], 100, "Pan fry", 5, 10, ["Shellfish", "Milk"], "Shrimp, butter, garlic, salt", "Philippines", 1000, [300])] },
            ],
          },
          {
            name: "Shrimp Tempura",
            description: "Battered shrimp for the fryer.",
            brands: [{ name: "Glacier Kitchen", variants: [v("Japanese Style", "Light tempura batter.", [240, 10, 12, 24, 460], 90, "Air fry", 8, 9, ["Shellfish", "Wheat", "Eggs"], "Shrimp, wheat flour, egg, vegetable oil", "Philippines", 900, [300])] }],
          },
        ],
      },
    ],
  },
  {
    name: "Vegetables and Fruits",
    description: "Garden vegetables and fruit chunks picked at their peak.",
    icon: "leaf",
    subcategories: [
      {
        name: "Vegetables",
        description: "Mixes, corn and potatoes.",
        types: [
          {
            name: "Mixed Vegetables",
            description: "Ready to steam vegetable blends.",
            brands: [
              {
                name: "Frostline Garden",
                variants: [
                  v("Garden Mix", "Carrots, peas, corn and green beans.", [65, 3, 0.3, 13, 60], 85, "Steam", 5, 18, [], "Carrots, green peas, corn, green beans", "Philippines", 140, [500, 1000]),
                  v("Stir Fry", "Broccoli, peppers and snap peas.", [55, 2.5, 0.3, 11, 55], 85, "Stir fry", 5, 18, [], "Broccoli, bell pepper, snap peas, carrots", "Philippines", 160, [500]),
                ],
              },
            ],
          },
          {
            name: "French Fries",
            description: "Potato fries for the air fryer or oven.",
            brands: [
              {
                name: "Cool Harvest",
                variants: [
                  v("Straight Cut", "Classic thin cut fries.", [150, 2, 6, 22, 40], 85, "Air fry", 14, 18, [], "Potatoes, vegetable oil", "Netherlands", 180, [750, 1500]),
                  v("Crinkle Cut", "Ridged fries that stay crisp.", [150, 2, 6, 22, 40], 85, "Air fry", 14, 18, [], "Potatoes, vegetable oil", "Netherlands", 185, [750]),
                ],
              },
            ],
          },
          {
            name: "Sweet Corn",
            description: "Sweet kernels for soups and sides.",
            brands: [{ name: "Frostline Garden", variants: [v("Golden Kernels", "Sweet yellow corn kernels.", [86, 3.3, 1.2, 19, 15], 80, "Steam", 4, 18, [], "Sweet corn", "Philippines", 150, [500])] }],
          },
        ],
      },
      {
        name: "Fruits",
        description: "Berries and tropical fruit for smoothies and desserts.",
        types: [
          {
            name: "Mixed Berries",
            description: "A blend of berries, picked and frozen ripe.",
            brands: [{ name: "Cool Harvest", variants: [v("Antioxidant Blend", "Strawberry, blueberry and raspberry.", [57, 0.8, 0.4, 14, 1], 100, "Thaw", 10, 18, [], "Strawberries, blueberries, raspberries", "Chile", 520, [300, 600])] }],
          },
          {
            name: "Mango Chunks",
            description: "Sweet mango pieces with no added sugar.",
            brands: [{ name: "Frostline Garden", variants: [v("Sweet Carabao", "Ripe carabao mango cubes.", [60, 0.8, 0.4, 15, 1], 100, "Thaw", 10, 18, [], "Carabao mango", "Philippines", 260, [500])] }],
          },
        ],
      },
    ],
  },
  {
    name: "Ready Meals and Desserts",
    description: "Heat and eat meals, plus ice cream and sweet treats.",
    icon: "bowl",
    subcategories: [
      {
        name: "Ready Meals",
        description: "Dumplings, rice and pizza for quick dinners.",
        types: [
          {
            name: "Dumplings",
            description: "Filled dumplings that steam in minutes.",
            brands: [
              {
                name: "Glacier Kitchen",
                variants: [
                  v("Pork and Chive", "Juicy pork filling with garlic chives.", [210, 9, 9, 24, 480], 100, "Steam", 10, 12, ["Wheat", "Soy", "Sesame"], "Pork, wheat flour, chives, soy sauce, sesame oil", "Philippines", 360, [500, 1000]),
                  v("Chicken and Veg", "Chicken and cabbage filling.", [190, 10, 7, 24, 450], 100, "Steam", 10, 12, ["Wheat", "Soy"], "Chicken, wheat flour, cabbage, soy sauce", "Philippines", 350, [500]),
                ],
              },
            ],
          },
          {
            name: "Fried Rice",
            description: "A full meal in a microwave bag.",
            brands: [{ name: "Snowpeak Fresh", variants: [v("Chicken Garlic", "Garlic rice with chicken and egg.", [165, 6, 5, 24, 420], 250, "Microwave", 4, 9, ["Eggs", "Soy"], "Rice, chicken, egg, garlic, soy sauce", "Philippines", 240, [500])] }],
          },
          {
            name: "Pizza",
            description: "Oven baked pizza with a crisp base.",
            brands: [{ name: "Arctic Farms", variants: [v("Pepperoni", "Tomato sauce, mozzarella and pepperoni.", [270, 12, 12, 28, 640], 120, "Oven bake", 15, 9, ["Milk", "Wheat"], "Wheat flour, mozzarella, pepperoni, tomato sauce", "Philippines", 480, [400])] }],
          },
        ],
      },
      {
        name: "Desserts",
        description: "Ice cream and chilled sweets.",
        types: [
          {
            name: "Ice Cream",
            description: "Creamy ice cream, scoopable after a short rest.",
            brands: [
              {
                name: "Iceberg Treats",
                variants: [
                  v("Vanilla Bean", "Classic vanilla with real bean flecks.", [207, 3.5, 11, 24, 80], 66, null, null, 12, ["Milk", "Eggs"], "Milk, cream, sugar, egg yolk, vanilla bean", "Philippines", 350, [450, 900], -20),
                  v("Ube Cheese", "Purple yam ice cream with cheese bits.", [215, 3.6, 11.5, 25, 90], 66, null, null, 12, ["Milk", "Eggs"], "Milk, cream, sugar, purple yam, cheese", "Philippines", 380, [900], -20),
                ],
              },
            ],
          },
          {
            name: "Mochi",
            description: "Soft rice cake treats with a cold center.",
            brands: [{ name: "Iceberg Treats", variants: [v("Mango", "Chewy mochi filled with mango ice cream.", [190, 2, 3, 40, 20], 60, "Thaw", 5, 9, ["Milk"], "Rice flour, sugar, mango, cream", "Japan", 1100, [180, 360], -20)] }],
          },
        ],
      },
    ],
  },
];
