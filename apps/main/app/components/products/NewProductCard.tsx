import { useEffect, useState } from 'react';
import AddToBasketButton from './AddToBasketButton';
import SaleBtn from '@/app/components/ui/SaleBtn';
import Image from 'next/image';

interface NewProductProps {
  id: string;
  name: string;
  category: string;
  price: number;
  mainImage: string;
  hoverImage: string;
  link: string;
  isNew?: boolean;
  showVatLabel?: boolean;
}

export default function NewProductCard({
  id,
  name,
  category,
  price,
  mainImage,
  hoverImage,
  link,
  isNew = true,
  showVatLabel = false,
}: NewProductProps) {
  const PLACEHOLDER_IMAGE = 'https://placehold.co/600x600/fcfaf8/eaddcf?text=No+Image';

  const [imgSrc, setImgSrc] = useState(mainImage || PLACEHOLDER_IMAGE);
  const [imgSrcHover, setImgSrcHover] = useState(hoverImage || null);

  useEffect(() => {
    setImgSrc(mainImage || PLACEHOLDER_IMAGE);
    setImgSrcHover(hoverImage || null);
  }, [mainImage, hoverImage]);

  const handleImageError = () => {
    setImgSrc(PLACEHOLDER_IMAGE);
  };

  const handleHoverImageError = () => {
    setImgSrcHover(null);
  };
  return (
    <div className="group bg-white border border-gray-100 rounded-xl overflow-hidden hover:shadow-lg transition-all duration-300 flex flex-col h-full relative">
      {/* New Badge - Using SaleBtn style */}
      {isNew && <SaleBtn text="NEW" />}

      {/* Image Section */}
      <div className="relative block overflow-hidden aspect-square bg-zinc-50">
        <a href={link} className="block w-full h-full relative group">
          <Image
            src={imgSrc}
            alt={name}
            fill
            className="object-cover transition-opacity duration-500 group-hover:opacity-0 group-hover:scale-105"
            onError={handleImageError}
          />
          {imgSrcHover && (
            <Image
              src={imgSrcHover}
              alt={`${name} alternative`}
              fill
              className="absolute inset-0 object-cover opacity-0 transition-opacity duration-500 group-hover:opacity-100 scale-110 group-hover:scale-100"
              onError={handleHoverImageError}
            />
          )}
        </a>
      </div>

      {/* Text Section */}
      <div className="p-2 md:p-3 flex flex-col grow text-center">
        {/* Category */}
        <span className="mb-1 block h-3 truncate text-[8px] font-bold uppercase tracking-widest text-primary-400/70 transition-colors duration-300 group-hover:text-primary-400 md:h-4 md:text-[9px]">
          {category}
        </span>

        {/* Name */}
        <a href={link} className="block">
          <h3 className="mb-2 line-clamp-2 h-7 overflow-hidden text-[10px] font-bold uppercase leading-[14px] tracking-tight text-zinc-800 transition-colors duration-300 group-hover:text-primary-400 md:h-8 md:text-[11px] md:leading-4">
            {name}
          </h3>
        </a>

        {/* Price */}
        <div className="mt-auto">
          <div className="mb-1 flex min-h-7 flex-wrap items-baseline justify-center gap-x-1.5 gap-y-0.5 overflow-hidden px-1 md:gap-x-3">
            <span className="min-w-0 truncate text-[18px] font-black leading-none tracking-tighter text-zinc-900 md:text-[22px]">
              £{price.toFixed(2)}
            </span>
            {showVatLabel && (
              <span className="shrink-0 text-[8px] font-bold uppercase tracking-tighter text-zinc-400 md:text-[9px]">
                inc. VAT
              </span>
            )}
          </div>

          <AddToBasketButton
            product={{
              id,
              name,
              price,
              image: mainImage,
            }}
            variant="outline"
            className="mt-2 md:mt-3 w-full py-1.5 md:py-2 text-[11px]"
          />
        </div>
      </div>
    </div>
  );
}
