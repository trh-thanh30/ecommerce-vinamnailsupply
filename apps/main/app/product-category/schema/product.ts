export interface Product {
  id: string;
  name: string;
  price: number;
  originalPrice?: number;
  currency: string;
  stockStatus: 'In Stock' | 'Out of Stock';
  dispatchTime: string;
  category: string;
  collection: string;
  description: string;
  images: string[];
  usageSteps: string[];
  promoText?: string;
  rating?: number;
  reviewCount?: number;
  discount?: number;
}

export const MOCK_PRODUCT: Product = {
  id: 'CNDS-BT-COMBO',
  name: 'CND Shellac – Base Coat 12.5ml & Top Coat 15ml COMBO',
  price: 32.0,
  originalPrice: 38.0,
  discount: 15,
  currency: '£',
  stockStatus: 'In Stock',
  dispatchTime: 'Usually dispatched within 24 hours',
  category: 'Gel Polish Essential - Top Coats',
  description:
    "CND Shellac is the breakthrough, patent-pending UV-3 technology that combines the ease of polish with the permanence of gels. A true innovation in chip-free, extended-wear color. Shellac applies like a polish—no jars—just one brush. And removal is just 10 minutes! No filing. No drills. Shellac is UV-cured, so there's zero drying time. It's thin and flexible like polish, but it provides strong natural nail protection with a resilient mirror finish that resists dulling and chipping.",
  images: [
    'https://www.hollywoodnailssupply.co.uk/wp-content/uploads/2019/09/shellac-combo-400x400.jpg',
    'https://www.hollywoodnailssupply.co.uk/wp-content/uploads/2016/10/51SDs7g613L._SX425_-247x296.jpg',
  ],
  usageSteps: [
    'Apply CND Shellac UV Base Coat, cure for 10 seconds under UV lamp.',
    'Apply CND Shellac UV Color Coat (x2), cure 2 minutes under UV lamp.',
    'Apply CND Shellac UV Top Coat, cure 2 minutes under UV lamp.',
    'Wipe Off Top Stick.',
    'Remove wrap with Acetone.',
    'Keep your finger.',
    'Wait 10 minutes and gently slide off.',
  ],
  collection: '',
  promoText: 'Save even more by purchasing top and base combo!',
  rating: 5,
  reviewCount: 1200,
};

export const RELATED_PRODUCTS = [
  {
    id: 'rel-4',
    name: '#04 Loyal To You',
    price: 9.0,
    img: 'https://www.hollywoodnailssupply.co.uk/wp-content/uploads/2021/04/Diva-9D-04-300x360.jpg',
  },
  {
    id: 'rel-12',
    name: '#12 Leafy Prowl',
    price: 9.0,
    img: 'https://www.hollywoodnailssupply.co.uk/wp-content/uploads/2021/04/Diva-9D-12-300x360.jpg',
  },
  {
    id: 'rel-6',
    name: '#06 Meow Or Never',
    price: 9.0,
    img: 'https://www.hollywoodnailssupply.co.uk/wp-content/uploads/2021/04/Diva-9D-06-300x360.jpg',
  },
  {
    id: 'rel-9',
    name: '#09 Knead Affection',
    price: 9.0,
    img: 'https://www.hollywoodnailssupply.co.uk/wp-content/uploads/2021/04/Diva-9D-09-300x360.jpg',
  },
];
