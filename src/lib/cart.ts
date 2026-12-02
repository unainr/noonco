import type { FlavourKey } from './flavours';

export type PackSize = 6 | 12 | 24;
export type PackFlavourChoice = FlavourKey | 'variety';

export interface PackOption {
  size: PackSize;
  title: string;
  price: number;
  perCan: string;
  summary: string;
}

export const PACK_OPTIONS: readonly PackOption[] = [
  {
    size: 6,
    title: '6-Pack Taster',
    price: 16,
    perCan: '$2.67 / can',
    summary: 'Six chilled 330 ml cans for your first tasting.',
  },
  {
    size: 12,
    title: '12-Pack Daily Case',
    price: 28,
    perCan: '$2.33 / can',
    summary: 'Our signature studio case for weekly fridge stock.',
  },
  {
    size: 24,
    title: '24-Pack Studio Box',
    price: 52,
    perCan: '$2.17 / can',
    summary: 'Full sharing box with free chilled express shipping.',
  },
];

export const FREE_SHIPPING_THRESHOLD = 45;

export interface CartItem {
  id: string;
  flavour: PackFlavourChoice;
  size: PackSize;
  title: string;
  unitPrice: number;
  quantity: number;
}

export function getPackPrice(size: PackSize): number {
  const found = PACK_OPTIONS.find((p) => p.size === size);
  return found ? found.price : 28;
}

export function getFlavourDisplayLabel(flavour: PackFlavourChoice): string {
  if (flavour === 'variety') return 'Peach + Guava Mix';
  return flavour === 'peach' ? 'White Peach' : 'Pink Guava';
}

export function addPackToCart(
  items: readonly CartItem[],
  flavour: PackFlavourChoice,
  size: PackSize,
): CartItem[] {
  const id = `${flavour}-${size}`;
  const existing = items.find((item) => item.id === id);
  if (existing) {
    return items.map((item) =>
      item.id === id ? { ...item, quantity: item.quantity + 1 } : item,
    );
  }
  const pack = PACK_OPTIONS.find((p) => p.size === size) ?? PACK_OPTIONS[1];
  return [
    ...items,
    {
      id,
      flavour,
      size,
      title: `${getFlavourDisplayLabel(flavour)} · ${pack.title}`,
      unitPrice: pack.price,
      quantity: 1,
    },
  ];
}

export function updateCartQuantity(
  items: readonly CartItem[],
  id: string,
  delta: number,
): CartItem[] {
  return items
    .map((item) =>
      item.id === id ? { ...item, quantity: item.quantity + delta } : item,
    )
    .filter((item) => item.quantity > 0);
}

export function removeCartItem(
  items: readonly CartItem[],
  id: string,
): CartItem[] {
  return items.filter((item) => item.id !== id);
}

export function computeCartSummary(items: readonly CartItem[]): {
  totalItems: number;
  subtotal: number;
  qualifiesFreeShipping: boolean;
  amountToFreeShipping: number;
} {
  let totalItems = 0;
  let subtotal = 0;
  for (const item of items) {
    totalItems += item.quantity;
    subtotal += item.unitPrice * item.quantity;
  }
  const qualifiesFreeShipping = subtotal >= FREE_SHIPPING_THRESHOLD;
  const amountToFreeShipping = Math.max(0, FREE_SHIPPING_THRESHOLD - subtotal);
  return {
    totalItems,
    subtotal,
    qualifiesFreeShipping,
    amountToFreeShipping,
  };
}
