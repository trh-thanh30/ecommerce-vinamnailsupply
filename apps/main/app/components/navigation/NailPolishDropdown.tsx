import Link from 'next/link';
import { ChevronDown } from 'lucide-react';
import Image from 'next/image';

interface DropdownItem {
  label: string;
  href: string;
}

interface FeaturedCollection {
  title: string;
  image: string;
  href: string;
}

interface NailPolishDropdownProps {
  showIcon?: boolean;
}

const FINISHES: DropdownItem[] = [
  { label: 'Crème', href: '#' },
  { label: 'Holographic', href: '#' },
  { label: 'Magnetic', href: '#' },
  { label: 'Shimmer', href: '#' },
  { label: 'Gelly', href: '#' },
  { label: 'Glitter', href: '#' },
];

const COLORS: DropdownItem[] = [
  { label: 'Reds & Pinks', href: '#' },
  { label: 'Blues & Greens', href: '#' },
  { label: 'Neutrals', href: '#' },
  { label: 'Black & Grey', href: '#' },
  { label: 'Pastels', href: '#' },
  { label: 'Yellows & Oranges', href: '#' },
];

const FEATURED_COLLECTIONS: FeaturedCollection[] = [
  {
    title: 'Summer Collection 2024',
    image:
      'https://images.unsplash.com/photo-1632345031435-8727f6897d53?q=80&w=300&h=200&auto=format&fit=crop',
    href: '#',
  },
  {
    title: 'Best Sellers',
    image:
      'https://images.unsplash.com/photo-1604654894610-df63bc536371?q=80&w=300&h=200&auto=format&fit=crop',
    href: '#',
  },
];

import { getCategoryUrl } from '../../../lib/utils';

export default function NailPolishDropdown({ showIcon }: NailPolishDropdownProps) {
  return (
    <li className="relative group">
      <Link
        href={getCategoryUrl('Nail Polish')}
        className="flex items-center gap-2 text-zinc-100 font-small hover:text-pink-500 transition duration-200 text-sm md:text-base whitespace-nowrap py-2"
      >
        NAIL POLISH{' '}
        {showIcon && (
          <ChevronDown
            size={16}
            className="text-zinc-400 group-hover:text-pink-500 transition-colors"
          />
        )}
      </Link>

      {/* Dropdown Wrapper */}
      <div className="absolute left-0 top-full pt-4 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-300 z-50">
        <div className="bg-zinc-900 border border-zinc-800 rounded-lg shadow-2xl w-[850px] overflow-hidden">
          <div className="flex">
            {/* Links Sections */}
            <div className="flex-1 p-8 grid grid-cols-2 gap-8 border-r border-zinc-800">
              {/* FINISH Column */}
              <div className="flex flex-col gap-4">
                <h3 className="text-zinc-100 font-bold text-xs tracking-[0.2em] border-b border-zinc-800 pb-2 uppercase">
                  Finish
                </h3>
                <ul className="flex flex-col gap-2.5">
                  {FINISHES.map((item) => (
                    <li key={item.label}>
                      <Link
                        href={item.href}
                        className="text-zinc-400 hover:text-pink-500 text-sm transition-colors block"
                      >
                        {item.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>

              {/* COLOR Column */}
              <div className="flex flex-col gap-4">
                <h3 className="text-zinc-100 font-bold text-xs tracking-[0.2em] border-b border-zinc-800 pb-2 uppercase">
                  Color
                </h3>
                <ul className="flex flex-col gap-2.5">
                  {COLORS.map((item) => (
                    <li key={item.label}>
                      <Link
                        href={item.href}
                        className="text-zinc-400 hover:text-pink-500 text-sm transition-colors block"
                      >
                        {item.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Featured Sections with Images */}
            <div className="w-[350px] bg-zinc-950 p-8 flex flex-col gap-6">
              <h3 className="text-zinc-100 font-bold text-xs tracking-[0.2em] border-b border-zinc-800 pb-2 uppercase">
                Featured
              </h3>
              <div className="space-y-6">
                {FEATURED_COLLECTIONS.map((collection) => (
                  <Link
                    key={collection.title}
                    href={collection.href}
                    className="group/item block space-y-3"
                  >
                    <div className="aspect-[3/2] overflow-hidden rounded-md border border-zinc-800 bg-zinc-900 relative">
                      <Image
                        src={collection.image}
                        alt={collection.title}
                        fill
                        className="object-cover transition-transform duration-500 group-hover/item:scale-110"
                      />
                    </div>
                    <h4 className="text-zinc-200 group-hover/item:text-pink-500 text-sm font-medium transition-colors">
                      {collection.title}
                    </h4>
                  </Link>
                ))}
              </div>

              <Link
                href="#"
                className="mt-2 text-pink-500 hover:text-pink-400 text-xs font-bold uppercase tracking-widest flex items-center gap-1 transition-colors"
              >
                View All Collections →
              </Link>
            </div>
          </div>
        </div>
      </div>
    </li>
  );
}
