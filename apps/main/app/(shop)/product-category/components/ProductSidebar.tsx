'use client';

import FallbackImage from '@/app/components/ui/FallbackImage';
import { useState } from 'react';
import { Search, ChevronRight, ChevronDown, Check } from 'lucide-react';

const CATEGORIES = [
  { name: 'Acrylic Nails system', count: 187, subcategories: [] },
  { name: 'Beauty', count: 18, subcategories: [] },
  {
    name: 'Gel Polish',
    count: 1062,
    subcategories: [
      { name: 'Base Coats', count: 12 },
      { name: 'Top Coats', count: 15 },
      { name: 'CND Shellac Essentials', count: 8 },
    ],
  },
  { name: 'DND DC Gel Polish', count: 245, subcategories: [] },
  { name: 'Nail Art Products', count: 320, subcategories: [] },
  { name: 'Tools & Equipment', count: 145, subcategories: [] },
];

const RECENTLY_VIEWED = [
  {
    id: 'r1',
    name: 'Diva 9D Cat Eye #11 – Sea Glass',
    price: 9.0,
    image:
      'https://www.hollywoodnailssupply.co.uk/wp-content/uploads/2019/09/shellac-combo-400x400.jpg',
  },
  {
    id: 'r2',
    name: 'CND Shellac – Base Coat 12.5ml & Top Coat 15ml COMBO',
    price: 32.0,
    image:
      'https://www.hollywoodnailssupply.co.uk/wp-content/uploads/2019/09/shellac-combo-400x400.jpg',
  },
];

export default function ProductSidebar() {
  const [searchQuery, setSearchQuery] = useState('');
  const [minPrice, setMinPrice] = useState(0);
  const [maxPrice, setMaxPrice] = useState(1000);

  const handleMinChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = Math.min(Number(e.target.value), maxPrice - 50);
    setMinPrice(value);
  };

  const handleMaxChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = Math.max(Number(e.target.value), minPrice + 50);
    setMaxPrice(value);
  };

  return (
    <aside className="space-y-10">
      {/* ... Categories Search and Category List remain unchanged ... */}
      {/* Categories Search */}
      <div className="space-y-4">
        <div className="relative border border-zinc-300 flex items-center bg-white group focus-within:border-zinc-900 transition-all duration-300 shadow-sm">
          <input
            type="text"
            placeholder="Search categories..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full py-3 px-4 text-[11px] font-medium text-zinc-900 focus:outline-none placeholder:text-zinc-400 bg-transparent"
          />
          <button
            type="button"
            className="bg-zinc-900 hover:bg-black p-3.5 text-white transition-colors duration-300 shrink-0"
            aria-label="Search categories"
          >
            <Search size={14} />
          </button>
        </div>

        <div className="space-y-2">
          <h3 className="text-[12px] font-medium text-zinc-900 uppercase tracking-widest border-b-2 border-zinc-900 pb-2 mb-6">
            Categories
          </h3>
          <nav className="flex flex-col gap-1">
            {CATEGORIES.map((cat, idx) => (
              <div key={idx} className="group border-b border-zinc-100 last:border-0">
                <button className="w-full flex items-start justify-between py-3 text-[11px] font-medium text-zinc-900 hover:text-pink-600 transition-colors uppercase tracking-widest gap-2">
                  <span className="text-left flex-1 leading-tight pt-0.5">{cat.name}</span>
                  <div className="flex items-center gap-1.5 shrink-0 pt-0.5">
                    <span className="text-[9px] font-medium text-zinc-400">({cat.count})</span>
                    {cat.subcategories.length > 0 ? (
                      <ChevronDown size={11} className="text-zinc-500" />
                    ) : (
                      <ChevronRight size={11} className="text-zinc-500" />
                    )}
                  </div>
                </button>
                {cat.subcategories.length > 0 && (
                  <div className="pl-6 pb-4 space-y-2 pt-1">
                    {cat.subcategories.map((sub, sidx) => (
                      <button
                        key={sidx}
                        className="w-full text-left py-1.5 text-[10px] font-medium text-zinc-800 hover:text-pink-600 uppercase tracking-widest transition-colors flex justify-between items-center"
                      >
                        <span>{sub.name}</span>
                        <span className="text-[9px] text-zinc-400 font-medium">({sub.count})</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </nav>
        </div>
      </div>

      {/* Filter By */}
      <div className="space-y-8 animate-in fade-in slide-in-from-left-4 duration-500">
        <div className="flex items-center justify-between border-b-2 border-zinc-900 pb-2 mb-6">
          <h3 className="text-[12px] font-medium text-zinc-900 uppercase tracking-widest">
            Filter By
          </h3>
          <button className="text-[8px] font-medium text-zinc-400 hover:text-zinc-900 uppercase tracking-widest transition-colors underline underline-offset-4 decoration-zinc-200">
            Clear All
          </button>
        </div>

        <div className="space-y-8">
          {/* Price Range */}
          <div className="space-y-4">
            <p className="text-[10px] font-medium text-zinc-900 uppercase tracking-widest flex items-center gap-2">
              <span className="w-1.5 h-1.5 bg-zinc-900"></span> Price Range
            </p>
            <div className="space-y-6">
              <div className="flex items-center gap-2">
                <div className="relative flex-1">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-[10px] font-medium text-zinc-900">
                    £
                  </span>
                  <input
                    type="number"
                    value={minPrice}
                    onChange={(e) => setMinPrice(Number(e.target.value))}
                    placeholder="Min"
                    className="w-full pl-6 pr-2 py-2 border border-zinc-300 text-[10px] font-medium text-zinc-900 focus:outline-none focus:border-zinc-900 transition-colors"
                  />
                </div>
                <span className="text-zinc-400 font-medium">—</span>
                <div className="relative flex-1">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-[10px] font-medium text-zinc-900">
                    £
                  </span>
                  <input
                    type="number"
                    value={maxPrice}
                    onChange={(e) => setMaxPrice(Number(e.target.value))}
                    placeholder="Max"
                    className="w-full pl-6 pr-2 py-2 border border-zinc-300 text-[10px] font-medium text-zinc-900 focus:outline-none focus:border-zinc-900 transition-colors"
                  />
                </div>
              </div>

              <div className="relative h-1.5 w-full bg-zinc-100 rounded-lg mt-8">
                <div
                  className="absolute h-1.5 bg-zinc-900 rounded-lg"
                  style={{
                    left: `${(minPrice / 1000) * 100}%`,
                    right: `${100 - (maxPrice / 1000) * 100}%`,
                  }}
                ></div>
                <input
                  type="range"
                  min="0"
                  max="1000"
                  value={minPrice}
                  onChange={handleMinChange}
                  className="absolute w-full h-1.5 bg-transparent appearance-none pointer-events-none cursor-pointer [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:pointer-events-auto [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-white [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-zinc-900 [&::-moz-range-thumb]:w-4 [&::-moz-range-thumb]:h-4 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:bg-white [&::-moz-range-thumb]:border-2 [&::-moz-range-thumb]:border-zinc-900"
                />
                <input
                  type="range"
                  min="0"
                  max="1000"
                  value={maxPrice}
                  onChange={handleMaxChange}
                  className="absolute w-full h-1.5 bg-transparent appearance-none pointer-events-none cursor-pointer [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:pointer-events-auto [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-white [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-zinc-900 [&::-moz-range-thumb]:w-4 [&::-moz-range-thumb]:h-4 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:bg-white [&::-moz-range-thumb]:border-2 [&::-moz-range-thumb]:border-zinc-900"
                />
              </div>
            </div>
          </div>

          {/* Brands Filter */}
          <div className="space-y-4">
            <p className="text-[10px] font-medium text-zinc-900 uppercase tracking-widest flex items-center gap-2">
              <span className="w-1.5 h-1.5 bg-zinc-900"></span> Brands
            </p>
            <div className="grid grid-cols-1 gap-2.5">
              {['OPI', 'CND', 'DND DC', 'China Glaze', 'Essie'].map((brand) => (
                <label
                  key={brand}
                  className="flex items-center justify-between group cursor-pointer"
                >
                  <div className="flex items-center gap-2.5">
                    <div className="w-4 h-4 border border-zinc-400 group-hover:border-zinc-900 transition-colors flex items-center justify-center relative bg-white">
                      <input type="checkbox" className="sr-only peer" />
                      <div className="scale-0 peer-checked:scale-100 transition-transform duration-200 text-zinc-900">
                        <Check size={12} strokeWidth={4} />
                      </div>
                    </div>
                    <span className="text-[10px] font-medium text-zinc-900 transition-colors uppercase">
                      {brand}
                    </span>
                  </div>
                  <span className="text-[9px] font-medium text-zinc-400">24</span>
                </label>
              ))}
            </div>
          </div>

          {/* Colors Filter */}
          <div className="space-y-4">
            <p className="text-[10px] font-medium text-zinc-900 uppercase tracking-widest flex items-center gap-2">
              <span className="w-1.5 h-1.5 bg-zinc-900"></span> Popular Colors
            </p>
            <div className="flex flex-wrap gap-2">
              {[
                { name: 'Red', hex: '#ef4444' },
                { name: 'Pink', hex: '#f472b6' },
                { name: 'Nude', hex: '#f5e1d2' },
                { name: 'White', hex: '#ffffff' },
                { name: 'Black', hex: '#000000' },
                { name: 'Blue', hex: '#3b82f6' },
                {
                  name: 'Glitter',
                  hex: 'conic-gradient(from 0deg, #ff0000, #ffff00, #00ff00, #00ffff, #0000ff, #ff00ff, #ff0000)',
                },
              ].map((color) => (
                <button
                  key={color.name}
                  title={color.name}
                  className="w-6 h-6 rounded-full border border-zinc-200 hover:scale-110 hover:border-zinc-900 transition-all duration-200 relative group shadow-sm"
                  style={{ background: color.hex }}
                >
                  <div className="absolute -top-8 left-1/2 -translate-x-1/2 bg-zinc-900 text-white text-[8px] px-1.5 py-1 rounded opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none uppercase whitespace-nowrap">
                    {color.name}
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Special Filters */}
          <div className="space-y-3 pt-2">
            {[
              { id: 'stock', label: 'In Stock Only' },
              { id: 'sale', label: 'On Sale' },
              { id: 'new', label: 'New Arrivals' },
            ].map((item) => (
              <label
                key={item.id}
                className="flex items-center justify-between group cursor-pointer"
              >
                <span className="text-[10px] font-medium text-zinc-900 transition-colors uppercase tracking-tight">
                  {item.label}
                </span>
                <div className="relative inline-flex items-center cursor-pointer">
                  <input type="checkbox" className="sr-only peer" />
                  <div className="w-8 h-4.5 bg-zinc-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full rtl:peer-checked:after:-translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:inset-s-[2px] after:bg-white after:border-zinc-300 after:border after:rounded-full after:h-3.5 after:w-3.5 after:transition-all peer-checked:bg-zinc-900"></div>
                </div>
              </label>
            ))}
          </div>

          {/* Apply Button */}
          <button className="w-full bg-zinc-900 text-white py-4 text-[10px] font-medium uppercase tracking-widest hover:bg-black transition-all duration-300 active:scale-[0.98] shadow-lg shadow-zinc-200">
            Apply Filter
          </button>
        </div>
      </div>

      {/* Recently Viewed */}
      <div className="space-y-6">
        <h3 className="text-[12px] font-medium text-zinc-900 uppercase tracking-widest border-b-2 border-zinc-900 pb-2 mb-6">
          Recently Viewed
        </h3>
        <div className="space-y-4">
          {RECENTLY_VIEWED.map((item) => (
            <div key={item.id} className="flex gap-3 group">
              <div className="w-16 h-16 bg-white border border-zinc-50 rounded p-1 shrink-0 group-hover:border-pink-100 transition-colors relative">
                <FallbackImage
                  src={item.image}
                  alt={item.name}
                  fill
                  fallbackVariant="thumbnail"
                  className="object-contain p-1"
                />
              </div>
              <div className="flex flex-col justify-center gap-1">
                <h4 className="text-[9px] font-medium text-zinc-800 uppercase tracking-tight leading-tight line-clamp-2 group-hover:text-pink-500 transition-colors">
                  {item.name}
                </h4>
                <p className="text-[10px] font-medium text-pink-500">£{item.price.toFixed(2)}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </aside>
  );
}
