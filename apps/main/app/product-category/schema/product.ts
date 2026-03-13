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
    id: '1',
    name: 'CND Shellac – Base Coat 12.5ml & Top Coat 15ml COMBO',
    price: 12.95,
    img: 'https://www.hollywoodnailssupply.co.uk/wp-content/uploads/2019/09/shellac-combo-300x360.jpg',
  },
  {
    id: '2',
    name: 'Gelish – Top and Base Coat Combo',
    price: 19.99,
    img: 'https://www.hollywoodnailssupply.co.uk/wp-content/uploads/2017/05/81AijtuhAL._SY355_-300x355.jpg',
  },
  {
    id: '3',
    name: 'DND DC Gel Base Coat – 500ml',
    price: 18.0,
    img: 'https://www.hollywoodnailssupply.co.uk/wp-content/uploads/2019/09/DND-DC-Gel-Base-Coat-–-500ml--300x360.jpg',
  },
  {
    id: '4',
    name: 'DND DC Gel Top Coat No Cleanser – 500ml',
    price: 10.5,
    img: 'https://www.hollywoodnailssupply.co.uk/wp-content/uploads/2019/09/DC-900-500ml-300x360.png',
  },
  {
    id: '5',
    name: 'DND Latex Gloves - 10 Boxes',
    price: 39.0,
    img: 'https://www.hollywoodnailssupply.co.uk/wp-content/uploads/2019/11/dnd-glovebox-1-300x360.jpg',
  },
];
export interface FullMockProduct {
  id: number;
  name: string;
  slug: string;
  sku: string;
  short_description: string;
  description: string;
  prices: {
    price: string;
    regular_price: string;
    sale_price: string;
    currency_symbol: string;
  };
  images: {
    src: string;
    thumbnail: string;
  }[];
  categories: {
    name: string;
  }[];
  tags: {
    name: string;
  }[];
  attributes: {
    name: string;
    terms: {
      name: string;
    }[];
  }[];
  average_rating: string;
  review_count: number;
  stock_availability: {
    text: string;
    class: string;
  };
}

export const FULL_MOCK_PRODUCT: FullMockProduct = {
  id: 127507,
  name: 'Assorted Rhinestone Kit – AB 1',
  slug: 'assorted-rhinestone-kit-ab-1',
  sku: 'ARK-AB1',
  short_description:
    '<p>20 different types of rhinestones and comes with the rhinestone picker.</p>',
  description: '',
  prices: {
    price: '3000',
    regular_price: '3000',
    sale_price: '3000',
    currency_symbol: '£',
  },
  images: [
    {
      src: 'https://www.hollywoodnailssupply.co.uk/wp-content/uploads/2021/11/ARK-AB1.jpg',
      thumbnail:
        'https://www.hollywoodnailssupply.co.uk/wp-content/uploads/2021/11/ARK-AB1-300x360.jpg',
    },
  ],
  categories: [
    {
      name: 'Nail Art Products',
    },
  ],
  tags: [
    {
      name: 'Large clear rhinestones',
    },
  ],
  attributes: [
    {
      name: 'Crystal size',
      terms: [
        { name: 'SS3' },
        { name: 'SS5' },
        { name: 'SS10' },
        { name: 'SS12' },
        { name: 'SS16' },
      ],
    },
    {
      name: 'Crystal colour',
      terms: [
        { name: 'Crystal AB' },
        { name: 'Crystal Clear' },
        { name: 'Jet Black' },
        { name: 'Rose Gold' },
      ],
    },
    {
      name: 'Pack size',
      terms: [{ name: '100pcs' }, { name: '720pcs' }, { name: '1440pcs' }],
    },
  ],
  average_rating: '4.8',
  review_count: 124,
  stock_availability: {
    text: 'In Stock',
    class: 'in-stock',
  },
};
