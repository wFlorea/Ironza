// What one piece of the countable common foods weighs: the part that's eaten, without peel, stone or shell. From the
// portion weights in USDA FoodData Central, except for the eggs, which follow the EU classes on the box (S under 53 g,
// M 53–63, L 63–73, XL from 73 g, with the shell, which is about 12% of the weight).
import type { FoodPieces, PieceSize } from './types'

/** More than this many of a small food is more likely a weight that happens to fit. */
const MAX_COUNT = 20

function each(grams: number, unit: FoodPieces['unit'] = 'piece'): FoodPieces {
  return { unit, sizes: [{ label: '', grams }] }
}

function sized(sizes: Record<string, number>, unit: FoodPieces['unit'] = 'piece'): FoodPieces {
  return { unit, sizes: Object.entries(sizes).map(([label, grams]) => ({ label, grams })) }
}

/** Piece weights by the name of the food in `foods-data.ts`. */
export const PIECES: Record<string, FoodPieces> = {
  // Eggs
  Egg: sized({ S: 43, M: 51, L: 60, XL: 69 }),
  'Egg (hard-boiled)': sized({ S: 43, M: 51, L: 60, XL: 69 }),
  'Egg (poached)': sized({ S: 43, M: 51, L: 60, XL: 69 }),
  'Egg (fried)': sized({ S: 40, M: 47, L: 55, XL: 63 }),
  'Egg white': sized({ S: 28, M: 34, L: 40, XL: 46 }),
  'Egg yolk': sized({ S: 15, M: 17, L: 20, XL: 23 }),
  'Scrambled eggs': sized({ S: 47, M: 56, L: 66, XL: 76 }, 'egg'),

  // Bread and potatoes
  'White bread': each(29, 'slice'),
  'Whole-wheat bread': each(32, 'slice'),
  'Multigrain bread': sized({ Medium: 26, Large: 41 }, 'slice'),
  'Rye bread': each(32, 'slice'),
  'Garlic bread': sized({ Small: 39, Medium: 79, Large: 118 }, 'slice'),
  'French toast': each(59, 'slice'),
  Pancakes: sized({ Small: 20, Medium: 50, Large: 90 }),
  Waffles: each(35),
  'Pita bread': each(60),
  Naan: each(177),
  Bagel: sized({ Small: 69, Medium: 105, Large: 131 }),
  'Burger bun': each(52),
  'Bread roll, white': each(43),
  'English muffin': each(57),
  Croissant: sized({ Small: 42, Medium: 57, Large: 67 }),
  'Flour tortilla': each(49),
  'Corn tortilla': each(24),
  'Rice cakes': each(9),
  'Rye crispbread': each(10),
  'Crackers (saltine)': each(3),
  'Crackers (buttery snack)': each(3.2),
  'Potatoes (boiled)': sized({ Small: 125, Medium: 167, Large: 300 }),
  'Potatoes (raw)': sized({ Small: 170, Medium: 213, Large: 369 }),
  'Baked potato, with skin': sized({ Small: 138, Medium: 173, Large: 299 }),
  'Sweet potato (baked)': sized({ Small: 60, Medium: 114, Large: 180 }),
  'Sweet potato (raw)': each(130),
  'Hash browns': each(55),

  // Meat, fish, cheese and meat-free
  'Chicken thigh, skinless (cooked)': each(116),
  'Chicken thigh, skin on (cooked)': each(137),
  'Chicken drumsticks (cooked)': each(105),
  'Chicken nuggets': each(16),
  'Bacon (cooked)': each(6.3, 'slice'),
  'Turkey bacon (cooked)': each(11, 'slice'),
  'Hot dog sausage': each(48),
  'Meatballs (beef and pork)': each(18.7),
  'Fish fingers': each(28),
  'Cheese slices (processed)': each(21, 'slice'),
  Falafel: each(17),
  'Veggie burger patty': each(100),

  // Fruit
  Banana: sized({ Small: 101, Medium: 118, Large: 136 }),
  Apple: sized({ Small: 149, Medium: 182, Large: 223 }),
  Orange: sized({ Small: 96, Medium: 131, Large: 184 }),
  Mandarin: sized({ Small: 76, Medium: 88, Large: 120 }),
  Pear: sized({ Small: 148, Medium: 178, Large: 230 }),
  Peach: sized({ Small: 130, Medium: 150, Large: 175 }),
  Nectarine: sized({ Small: 129, Medium: 142, Large: 156 }),
  Grapefruit: sized({ Small: 200, Medium: 256, Large: 332 }),
  Figs: sized({ Small: 40, Medium: 50, Large: 64 }),
  Apricot: each(35),
  Plum: each(66),
  Kiwi: each(69),
  Avocado: each(136),
  Pomegranate: each(282),
  'Passion fruit': each(18),
  Lemon: each(58),
  Strawberries: each(12),
  Cherries: each(8.2),
  'Medjool dates': each(24),
  Prunes: each(9.5),
  'Dried figs': each(8.4),

  // Vegetables
  Tomato: sized({ Small: 91, Medium: 123, Large: 182 }),
  'Cherry tomatoes': each(17),
  Carrots: sized({ Small: 50, Medium: 61, Large: 72 }),
  'Red pepper': sized({ Small: 74, Medium: 119, Large: 164 }),
  'Green pepper': sized({ Small: 74, Medium: 119, Large: 164 }),
  Onion: sized({ Small: 70, Medium: 110, Large: 150 }),
  'Corn on the cob (boiled)': sized({ Small: 89, Medium: 103, Large: 118 }),
  Cucumber: each(301),
  Mushrooms: each(18),
  'Brussels sprouts': each(19),
  'Spring onions': each(15),
  Radishes: each(4.5),
  'Chilli pepper': each(45),
  'Green olives': each(2.7),
  'Black olives': each(4.4),
  Celery: sized({ Small: 17, Medium: 40, Large: 64 }, 'stalk'),
  Garlic: each(3, 'clove'),

  // Sweets and snacks
  'Brazil nuts': each(5),
  'Chocolate chip cookies': sized({ Small: 12.2, Large: 40 }),
  'Chocolate sandwich cookies': each(12),
  Shortbread: each(11.8),
  Brownie: each(56),
  'Blueberry muffin': sized({ Small: 66, Medium: 113, Large: 139 }),
  'Chocolate chip muffin': sized({ Small: 70, Medium: 130, Large: 180 }),
  'Doughnut, glazed': sized({ Small: 31, Medium: 60, Large: 75 }),
  'Cereal bar': each(28),
  'Ice lolly': each(52),

  // Dishes
  'Pizza, cheese': sized({ Small: 80, Medium: 86, Large: 119 }, 'slice'),
  'Pizza, pepperoni': sized({ Small: 86, Medium: 88, Large: 124 }, 'slice'),
  Hamburger: each(145),
  Cheeseburger: each(165),
  'Chicken burger, fried': each(140),
  'Chicken burger, grilled': each(140),
  'Hot dog in a bun': each(102),
  'Gyro (pita wrap)': each(200),
  Burrito: sized({ Medium: 220, Large: 330 }),
  Tacos: sized({ Medium: 105, Large: 160 }),
  'Quesadilla, chicken': each(140),
  'Sushi, salmon roll': each(30),
  'Spring rolls': each(64),
  'Cheese sandwich': each(102),
  'Ham sandwich': each(115),
  'Ham and cheese sandwich': each(135),
  'Tuna mayo sandwich': each(180),
  'BLT sandwich': each(105),
}

/** The size to start from: medium, or the first one without a medium. */
export function usualSize({ sizes }: FoodPieces): PieceSize {
  return sizes.find(({ label }) => label === 'M' || label === 'Medium') ?? sizes[0]
}

/** What `count` pieces weigh, to 0.1 g. */
export function gramsOf(count: number, size: PieceSize): number {
  return Math.round(count * size.grams * 10) / 10
}

/** The number of pieces closest to a weight, in halves and at least half a piece. */
export function nearestCount(grams: number, size: PieceSize): number {
  return Math.max(0.5, Math.round((grams / size.grams) * 2) / 2)
}

/** The pieces a weight was logged as, or null when it isn't a number of them: only the grams are saved. */
export function piecesIn(grams: number, pieces: FoodPieces): { count: number; size: PieceSize } | null {
  const usual = usualSize(pieces)
  for (const size of [usual, ...pieces.sizes.filter((other) => other !== usual)]) {
    const count = nearestCount(grams, size)
    const likely = count <= MAX_COUNT && (count < 10 || Number.isInteger(count))
    if (likely && gramsOf(count, size) === grams) return { count, size }
  }
  return null
}
