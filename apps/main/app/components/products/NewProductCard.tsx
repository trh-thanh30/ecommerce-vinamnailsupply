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
        <span className="text-[8px] md:text-[9px] font-bold text-primary-400/70 group-hover:text-primary-400 mb-1 uppercase tracking-widest transition-colors duration-300">
          {category}
        </span>

        {/* Name */}
        <a href={link} className="block">
          <h3 className="text-[10px] md:text-[11px] font-bold text-zinc-800 group-hover:text-primary-400 line-clamp-2 min-h-6 md:min-h-7.5 mb-2 uppercase tracking-tight leading-tight transition-colors duration-300">
            {name}
          </h3>
        </a>

        {/* Price */}
        <div className="mt-auto">
          <div className="flex items-baseline justify-center gap-x-2 md:gap-x-3 mb-1">
            <span className="text-[18px] md:text-[22px] font-black text-zinc-900 whitespace-nowrap tracking-tighter leading-none">
              £{price.toFixed(2)}
            </span>
            <span className="text-[8px] md:text-[9px] font-bold text-zinc-400 uppercase tracking-tighter whitespace-nowrap">
              inc. VAT
            </span>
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
