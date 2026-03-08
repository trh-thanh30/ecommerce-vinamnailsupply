'use client';

import Link from 'next/link';
import { Star, Users, Truck, ShieldCheck } from 'lucide-react';

export default function TrustBar() {
  const items = [
    {
      icon: <ShieldCheck size={16} className="text-black" />,
      title: 'Guaranteed authentic products',
      subtitle: 'Unbeatable prices for retail and wholesale',
      linkText: '',
      href: '#',
    },
    {
      icon: (
        <div className="flex gap-0.5 text-black">
          {[...Array(5)].map((_, i) => (
            <Star key={i} size={14} fill="currentColor" />
          ))}
        </div>
      ),
      title: 'Google Reviews',
      subtitle: 'Over 450 5* Customer Reviews',
      linkText: '',
      href: '#',
    },
    {
      icon: <Users size={16} className="text-black" />,
      title: 'Nails Supply Store based in London',
      subtitle: 'Shop online or in store',
      linkText: 'Learn more',
      href: '#',
      isLink: true,
    },
    {
      icon: <Truck size={16} className="text-black" />,
      title: 'Free UK Mainland delivery over £100',
      subtitle: 'Shipping to Europe',
      linkText: 'Learn more',
      href: '#',
      isLink: true,
    },
  ];

  return (
    <div className="bg-white border-b border-gray-100 py-3">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-primary">
        {/* Desktop Grid */}
        <div className="hidden md:grid grid-cols-4 gap-4 divide-x divide-gray-100">
          {items.map((item, index) => (
            <div key={index} className="flex flex-col items-center text-center px-4 first:pl-0">
              <div className="flex items-center gap-2 mb-1">
                {item.icon}
                <h2 className="text-xs font-bold uppercase tracking-tight">{item.title}</h2>
              </div>
              <div className="flex flex-col items-center">
                <p className="text-[10px] text-gray-500 font-medium">{item.subtitle}</p>
                {item.isLink && (
                  <Link
                    href={item.href}
                    className="text-[10px] text-zinc-400 underline uppercase tracking-wider font-semibold hover:text-pink-500 transition mt-0.5"
                  >
                    {item.linkText}
                  </Link>
                )}
              </div>
            </div>
          ))}
        </div>

        {/* Mobile Slider */}
        <div className="md:hidden flex overflow-x-auto snap-x snap-mandatory scrollbar-hide gap-0">
          {items.map((item, index) => (
            <div
              key={index}
              className="min-w-full snap-center flex flex-col items-center text-center px-6"
            >
              <div className="flex items-center gap-2 mb-1">
                {item.icon}
                <h2 className="text-xs font-bold uppercase tracking-tight">{item.title}</h2>
              </div>
              <p className="text-[10px] text-gray-500 font-medium">{item.subtitle}</p>
              {item.isLink && (
                <Link
                  href={item.href}
                  className="text-[10px] text-pink-500 underline uppercase tracking-wider font-semibold mt-1"
                >
                  {item.linkText}
                </Link>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
