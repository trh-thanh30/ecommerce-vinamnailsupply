'use client';
import React from 'react';
import NewProductCard from '@/app/components/products/NewProductCard';

const NEW_PRODUCTS = [
  {
    id: '196695',
    name: 'Art House DIVA #290',
    category: 'Happy Trails Collection 255-290',
    price: 8.5,
    mainImage:
      'https://www.hollywoodnailssupply.co.uk/wp-content/uploads/2026/02/DV-290-DOT-300x360.png',
    hoverImage:
      'https://www.hollywoodnailssupply.co.uk/wp-content/uploads/2026/02/DV-290-HS_4-300x360.png',
    link: '#',
    isNew: true,
  },
  {
    id: '196696',
    name: 'Art House DIVA #289',
    category: 'Happy Trails Collection 255-290',
    price: 8.5,
    mainImage:
      'https://www.hollywoodnailssupply.co.uk/wp-content/uploads/2026/02/DV-289-DOT-300x360.png',
    hoverImage:
      'https://www.hollywoodnailssupply.co.uk/wp-content/uploads/2026/02/DV-289-HS-300x360.png',
    link: '#',
    isNew: true,
  },
  {
    id: '196697',
    name: 'Art House DIVA #288',
    category: 'Happy Trails Collection 255-290',
    price: 8.5,
    mainImage:
      'https://www.hollywoodnailssupply.co.uk/wp-content/uploads/2026/02/DV-288-DOT-300x360.png',
    hoverImage:
      'https://www.hollywoodnailssupply.co.uk/wp-content/uploads/2026/02/DV-288-HS-300x360.png',
    link: '#',
    isNew: true,
  },
  {
    id: '196698',
    name: 'Art House DIVA #287',
    category: 'Happy Trails Collection 255-290',
    price: 8.5,
    mainImage:
      'https://www.hollywoodnailssupply.co.uk/wp-content/uploads/2026/02/DV-287-DOT-300x360.png',
    hoverImage:
      'https://www.hollywoodnailssupply.co.uk/wp-content/uploads/2026/02/DV-287-HS_2-300x360.png',
    link: '#',
    isNew: true,
  },
  {
    id: '196699',
    name: 'Art House DIVA #286',
    category: 'Happy Trails Collection 255-290',
    price: 8.5,
    mainImage:
      'https://www.hollywoodnailssupply.co.uk/wp-content/uploads/2026/02/DV-286-DOT-300x360.png',
    hoverImage:
      'https://www.hollywoodnailssupply.co.uk/wp-content/uploads/2026/02/DV-286-HS-300x360.png',
    link: '#',
    isNew: true,
  },
  {
    id: '196700',
    name: 'Art House DIVA #285',
    category: 'Happy Trails Collection 255-290',
    price: 8.5,
    mainImage:
      'https://www.hollywoodnailssupply.co.uk/wp-content/uploads/2026/02/DV-285-DOT-300x360.png',
    hoverImage:
      'https://www.hollywoodnailssupply.co.uk/wp-content/uploads/2026/02/DV-285-HS-300x360.png',
    link: '#',
    isNew: true,
  },
];

export default function NewProductView() {
  return (
    <div className="bg-white min-h-screen pb-20">
      {/* Header Section */}
      <div className="max-w-7xl mx-auto px-4 pt-12 pb-8">
        <h1 className="text-2xl md:text-3xl font-black uppercase tracking-widest text-zinc-900 mb-6 flex items-center gap-3">
          NEW NAIL PRODUCTS
        </h1>

        <div className="bg-zinc-50 border-l-4 border-pink-500 p-8 rounded-r-xl shadow-sm">
          <p className="text-[13px] leading-relaxed text-zinc-600 font-medium max-w-4xl">
            &quot;At Hollywood Nails Supply, we strive to bring you the latest products needed for
            your business to succeed. Where we differ from other online retailers is that we are
            active within the nail tech community due to our presence in a real physical retail
            store in the heart of London.
            <br />
            <br />
            Whether it&apos;s the latest colours from top gel polishes brands such as OPI, Gelish,
            Shellac or the latest improved nail strengthener formula… we listen to the requests of
            our customers.&quot;
          </p>
        </div>
      </div>
      {/* Product Grid */}
      <div className="max-w-7xl mx-auto px-4 mt-12">
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
          {NEW_PRODUCTS.map((product) => (
            <NewProductCard key={product.id} {...product} />
          ))}
        </div>
      </div>
    </div>
  );
}
