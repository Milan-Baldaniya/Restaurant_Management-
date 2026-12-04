import type { MenuItem } from '@/lib/services/types';

/**
 * The few dishes the demo phone on the home page shows. They are the demo restaurant's own photographs (licensed stock photographs,
 * credited in docs/09-website.md), named in all three languages, so the phone can change language the way a guest's would.
 */
const dish = (id: string, en: string, hi: string, gu: string, price: number): MenuItem => ({
  id,
  categoryId: 'demo-popular',
  name: { en, hi, gu },
  description: { en: '' },
  price,
  imageUrl: `/landing/dishes/${id}.webp`,
  dietary: 'veg',
  isAvailable: true,
  isPopular: id === 'paneer-tikka',
  spiceLevel: null,
  prepMinutes: null,
});

export const DEMO_DISHES: MenuItem[] = [
  dish('paneer-tikka', 'Paneer tikka', 'पनीर टिक्का', 'પનીર ટીક્કા', 260),
  dish('masala-dosa', 'Masala dosa', 'मसाला डोसा', 'મસાલા ઢોસા', 140),
  dish('pav-bhaji', 'Pav bhaji', 'पाव भाजी', 'પાવ ભાજી', 130),
  dish('veg-thali', 'Veg thali', 'वेज थाली', 'વેજ થાળી', 320),
  dish('gulab-jamun', 'Gulab jamun', 'गुलाब जामुन', 'ગુલાબ જામુન', 70),
  dish('masala-chai', 'Masala chai', 'मसाला चाय', 'મસાલા ચા', 30),
];
