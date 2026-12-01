import { insert_slide, verify_deck } from './linked_list.js';
import { count_decks, insert_deck } from './queries.js';
import type { Accent, Layout, SlideInput } from './types.js';

type Facts = { temperature_c?: number; shelf_life_days?: number; price_php?: number };

function slide(layout: Layout, accent: Accent, title: string, subtitle: string, body: string, facts: Facts = {}): SlideInput {
  return {
    layout,
    accent,
    title,
    subtitle,
    body,
    temperature_c: facts.temperature_c ?? null,
    shelf_life_days: facts.shelf_life_days ?? null,
    price_php: facts.price_php ?? null,
  };
}

const sample_decks = [
  {
    title: 'Hotdog',
    subtitle: 'Frozen Franks For The Shop Freezer',
    category: 'Frozen Meats',
    slides: [
      slide('cover', 'ice', 'Hotdog Range', 'Frozen franks, ready in minutes', 'Stored at -18 °C and sold in family packs.'),
      slide('product', 'flame', 'Classic Beef Franks', '1 kg pack, 20 pieces', 'Smoky, juicy and firm. Boil for 5 minutes or grill until browned.', { temperature_c: -18, shelf_life_days: 270, price_php: 289 }),
      slide('product', 'citrus', 'Cheese Franks', '1 kg pack, 20 pieces', 'A soft cheese center that melts on the grill. Popular with kids.', { temperature_c: -18, shelf_life_days: 240, price_php: 319 }),
      slide('product', 'berry', 'Jumbo Chicken Franks', '500 g pack, 6 pieces', 'A lighter bite with less fat. Great for hotdog sandwiches.', { temperature_c: -18, shelf_life_days: 210, price_php: 199 }),
      slide('tips', 'ice', 'Safe Thawing', 'Three rules for the customer', 'Thaw in the fridge overnight.\nNever refreeze thawed franks.\nCook until hot all the way through.'),
      slide('note', 'slate', 'Ask The Counter', 'Bulk orders for parties', 'Cases of 10 packs are available with a bulk discount.'),
    ],
  },
  {
    title: 'Chicken Nuggets',
    subtitle: 'Crispy Bites From Freezer To Plate',
    category: 'Frozen Poultry',
    slides: [
      slide('cover', 'citrus', 'Chicken Nuggets', 'Crispy outside, tender inside', 'Every pack is frozen right after breading to lock in the crunch.'),
      slide('product', 'citrus', 'Crispy Nuggets', '1 kg pack', 'Golden breading with a mild seasoning. The everyday favorite.', { temperature_c: -18, shelf_life_days: 300, price_php: 249 }),
      slide('product', 'flame', 'Spicy Nuggets', '1 kg pack', 'The same crunch with a peppery kick.', { temperature_c: -18, shelf_life_days: 300, price_php: 259 }),
      slide('product', 'mint', 'Chicken Tenders', '750 g pack', 'Whole strips of breast meat in a light crust.', { temperature_c: -18, shelf_life_days: 270, price_php: 329 }),
      slide('tips', 'ice', 'Oven Or Air Fryer', 'Cook straight from frozen', 'Air fryer: 200 °C for 10 minutes.\nOven: 220 °C for 18 minutes, turn once.\nDo not microwave, the breading goes soft.'),
    ],
  },
  {
    title: 'Mixed Vegetables',
    subtitle: 'Garden Freshness Locked In',
    category: 'Frozen Vegetables',
    slides: [
      slide('cover', 'mint', 'Mixed Vegetables', 'Picked, blanched and frozen the same day', 'Ready for soups, fried rice and stir fries.'),
      slide('product', 'mint', 'Garden Mix', '1 kg pack', 'Carrots, peas, corn and green beans in one bag.', { temperature_c: -18, shelf_life_days: 540, price_php: 179 }),
      slide('product', 'citrus', 'Sweet Corn Kernels', '1 kg pack', 'Sweet and bright. Good in salads, soups and pasta.', { temperature_c: -18, shelf_life_days: 540, price_php: 129 }),
      slide('product', 'mint', 'Broccoli Florets', '750 g pack', 'Firm florets that keep their color when steamed.', { temperature_c: -18, shelf_life_days: 480, price_php: 159 }),
      slide('tips', 'ice', 'Cook From Frozen', 'Do not thaw first', 'Steam for 4 minutes or stir fry on high heat.\nThawing makes vegetables soggy.\nSeal the bag tight after opening.'),
    ],
  },
  {
    title: 'Ice Cream Tubs',
    subtitle: 'Scoop Shop Flavors For Home',
    category: 'Frozen Desserts',
    slides: [
      slide('cover', 'berry', 'Ice Cream Tubs', 'Big tubs for the whole family', 'Stored at -18 °C or colder. Keep the lid sealed.'),
      slide('product', 'ice', 'Vanilla Bean', '1.5 L tub', 'Creamy vanilla with real bean specks.', { temperature_c: -18, shelf_life_days: 365, price_php: 279 }),
      slide('product', 'berry', 'Ube Swirl', '1.5 L tub', 'Purple yam ice cream with a sweet ube ribbon.', { temperature_c: -18, shelf_life_days: 365, price_php: 299 }),
      slide('product', 'citrus', 'Mango Sorbet', '1 L tub', 'Dairy free and made with ripe mango.', { temperature_c: -18, shelf_life_days: 365, price_php: 259 }),
      slide('tips', 'ice', 'Keep It Scoopable', 'Small habits, better ice cream', 'Close the lid right after scooping.\nStore at the back of the freezer, away from the door.\nLet it sit for 5 minutes before scooping.'),
      slide('note', 'slate', 'Party Packs', 'Order three days ahead', 'Ask the counter for a cooler box with dry ice.'),
    ],
  },
];

export interface SeedSummary {
  decks: number;
  slides: number;
}

export function seed_sample_data(): SeedSummary | null {
  if (count_decks() > 0) return null;
  let slides = 0;
  for (const sample of sample_decks) {
    const deck = insert_deck(sample.title, sample.subtitle, sample.category);
    for (const input of sample.slides) {
      insert_slide(deck.id, input, { kind: 'tail' });
      slides += 1;
    }
    const check = verify_deck(deck.id);
    if (!check.ok) throw new Error(`sample presentation ${sample.title} is broken: ${check.problems.join('; ')}`);
  }
  return { decks: sample_decks.length, slides };
}
