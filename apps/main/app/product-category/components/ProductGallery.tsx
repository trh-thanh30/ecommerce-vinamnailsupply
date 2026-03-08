import { useState } from 'react';
import Image from 'next/image';
import SaleBadge from './SaleBadge';

export default function ProductGallery({
  images,
  discount,
}: {
  images: string[];
  discount?: number;
}) {
  const [activeImage, setActiveImage] = useState(images[0]);

  return (
    <div className="grid grid-cols-1 gap-1 relative justify-items-start">
      <div className="w-full max-w-[320px] aspect-square bg-white border border-zinc-100 relative group overflow-hidden">
        <SaleBadge discount={discount} />
        {/* Main Image */}
        <Image
          src={activeImage || images[0] || ''}
          alt="Product Gallery Main"
          width={320}
          height={320}
          className="w-full h-full object-contain p-1 transition-all hover:scale-105 duration-700"
        />
        {/* Zoom Button */}
        <div className="absolute top-4 right-4 bg-white/80 backdrop-blur-sm p-2 rounded-full opacity-0 group-hover:opacity-100 transition-opacity">
          <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="text-zinc-600"
          >
            <circle cx="11" cy="11" r="8" />
            <path d="m21 21-4.3-4.3" />
          </svg>
        </div>
      </div>
      {/* Thumbnail */}
      <div className="grid grid-flow-col auto-cols-max gap-1 justify-start -mt-2">
        {images.map((img, idx) => (
          <button
            key={idx}
            onClick={() => setActiveImage(img)}
            className={`w-12 h-12 border overflow-hidden transition-all bg-white p-1 ${activeImage === img ? 'border-pink-500 scale-105' : 'border-zinc-100 opacity-60 hover:opacity-100'}`}
          >
            <Image
              src={img}
              alt={`Thumbnail ${idx}`}
              width={48}
              height={48}
              className="w-full h-full object-contain"
            />
          </button>
        ))}
      </div>
    </div>
  );
}
