'use client';

import React, { useState } from 'react';
import { Dialog, DialogContent, DialogTitle, DialogDescription } from '@repo/ui/dialog';
import Image from 'next/image';
import Link from 'next/link';
import AddToBasketButton from '../products/AddToBasketButton';
import AddToWishlistButton from '../products/AddToWishlistButton';
import { Star, Truck, ShieldCheck, Minus, Plus } from 'lucide-react';
import SaleBtn from './SaleBtn';
import { useImageZoom } from '../../product-category/hooks/useImageZoom';
import { FULL_MOCK_PRODUCT } from '../../product-category/schema/product';
import { formatPrice } from '@/lib/utils';

interface PreviewProductProps {
  isOpen: boolean;
  onClose: () => void;
  product: {
    id: string;
    img: string;
    productName: string;
    category: string;
    originPrice: number;
    priceNow: number;
  };
}

export default function PreviewProduct({ isOpen, onClose, product }: PreviewProductProps) {
  const [quantity, setQuantity] = useState(1);
  const { zoomStyles, handleMouseMove, handleMouseEnter, handleMouseLeave, isZoomed } =
    useImageZoom();

  const mockGallery = FULL_MOCK_PRODUCT.images;
  const [activeImage, setActiveImage] = useState(mockGallery[0]?.src || product?.img || '');

  const [selectedAttributes, setSelectedAttributes] = useState<Record<string, string>>(() => {
    const initial: Record<string, string> = {};
    FULL_MOCK_PRODUCT.attributes.forEach((attr) => {
      if (attr.terms[0]) {
        initial[attr.name] = attr.terms[0].name;
      }
    });
    return initial;
  });

  if (!product) return null;

  const handleAttributeSelect = (name: string, term: string) => {
    setSelectedAttributes((prev) => ({
      ...prev,
      [name]: term,
    }));
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-[90vw] w-full p-0 overflow-hidden bg-[#fff9f3] border border-[#eaddcf] shadow-2xl rounded-none duration-300 ease-in-out">
        <DialogTitle className="sr-only">Product Preview - {FULL_MOCK_PRODUCT.name}</DialogTitle>
        <DialogDescription className="sr-only">
          Detailed preview of {FULL_MOCK_PRODUCT.name} including images, price, and attributes.
        </DialogDescription>
        <div className="flex flex-col lg:flex-row h-full max-h-[92vh] lg:h-[85vh] min-h-[700px]">
          {/* Column 1: Image Gallery */}
          <div className="w-full lg:w-[40%] bg-white relative border-r border-[#eaddcf]/50 flex flex-row p-4 md:p-6 gap-6 overflow-hidden">
            {/* Vertical Thumbnails */}
            <div className="flex flex-col gap-3 overflow-y-auto max-h-full pb-4 scrollbar-hide shrink-0">
              {mockGallery.map((img, i) => (
                <div
                  key={i}
                  onClick={() => setActiveImage(img.src)}
                  className={`w-14 h-14 md:w-20 md:h-20 relative rounded-none border-2 cursor-pointer transition-all duration-300 ${activeImage === img.src ? 'border-primary-pink scale-105 shadow-md' : 'border-zinc-100 hover:border-[#eaddcf]'}`}
                >
                  <Image src={img.src} alt={`thumbnail-${i}`} fill className="object-cover p-1" />
                </div>
              ))}
            </div>

            {/* Main Image Container */}
            <div className="relative flex-1 bg-white border border-[#eaddcf]/30 overflow-hidden cursor-zoom-in group">
              <div
                className="relative w-full h-full transition-transform duration-300"
                onMouseMove={handleMouseMove}
                onMouseEnter={handleMouseEnter}
                onMouseLeave={handleMouseLeave}
              >
                <div className="w-full h-full relative" style={zoomStyles}>
                  <Image
                    src={activeImage}
                    alt={product.productName}
                    fill
                    className="object-contain p-8"
                    priority
                  />
                </div>
              </div>

              {product.originPrice > product.priceNow && (
                <div className="absolute top-4 left-4 scale-125">
                  <SaleBtn />
                </div>
              )}

              {!isZoomed && (
                <div className="absolute bottom-4 right-4 bg-emerald/5 backdrop-blur-sm px-4 py-2 text-[9px] font-black text-emerald uppercase tracking-[0.2em] border border-emerald/10 pointer-events-none">
                  Hover to Zoom
                </div>
              )}
            </div>
          </div>

          {/* Column 2: Product Info */}
          <div className="w-full lg:w-[35%] p-8 md:p-12 flex flex-col overflow-y-auto bg-[#fff9f3]/50 border-r border-[#eaddcf]/50">
            <div className="mb-6 flex items-center gap-3">
              <span className="bg-emerald text-white px-3 py-1 text-[9px] font-black uppercase tracking-widest">
                PREMIUM
              </span>
              <span className="text-primary-pink text-[10px] font-black uppercase tracking-[0.2em]">
                {FULL_MOCK_PRODUCT.categories[0]?.name}
              </span>
            </div>

            <h2 className="text-xl md:text-2xl font-black text-emerald leading-tight mb-4 tracking-tight uppercase">
              {FULL_MOCK_PRODUCT.name}
            </h2>

            <div className="flex items-center gap-4 mb-8">
              <div className="flex items-center gap-1 text-primary-pink">
                {[...Array(5)].map((_, i) => (
                  <Star
                    key={i}
                    size={14}
                    fill="currentColor"
                    className={
                      i < Math.floor(parseFloat(FULL_MOCK_PRODUCT.average_rating))
                        ? 'text-primary-pink'
                        : 'text-zinc-200'
                    }
                  />
                ))}
              </div>
              <span className="text-emerald font-black text-xs">
                {FULL_MOCK_PRODUCT.average_rating}
              </span>
              <span className="text-[#eaddcf] text-xs">|</span>
              <span className="text-emerald/40 text-[11px] font-bold uppercase tracking-widest cursor-pointer hover:text-emerald transition-colors">
                {FULL_MOCK_PRODUCT.review_count} Reviews
              </span>
            </div>

            <div className="mb-8 flex items-baseline gap-4">
              <span className="text-4xl font-black text-emerald tracking-tighter leading-none">
                {FULL_MOCK_PRODUCT.prices.currency_symbol}
                {formatPrice(FULL_MOCK_PRODUCT.prices.price)}
              </span>
              {FULL_MOCK_PRODUCT.prices.regular_price !== FULL_MOCK_PRODUCT.prices.price && (
                <div className="flex items-baseline gap-2">
                  <span className="text-lg text-emerald/20 line-through font-bold">
                    {FULL_MOCK_PRODUCT.prices.currency_symbol}
                    {formatPrice(FULL_MOCK_PRODUCT.prices.regular_price)}
                  </span>
                </div>
              )}
            </div>

            <div className="space-y-8 pt-8 border-t border-[#eaddcf]">
              {/* Short Description */}
              <div className="space-y-4">
                <h4 className="text-[10px] font-black text-emerald uppercase tracking-[0.2em]">
                  The Collection
                </h4>
                <div
                  className="text-emerald/70 leading-relaxed text-sm font-medium
                                        [&_p]:mb-4 [&_ul]:space-y-2 [&_ul]:mb-4 [&_li]:relative [&_li]:pl-6 
                                        [&_li::before]:content-['•'] [&_li::before]:absolute [&_li::before]:left-0 [&_li::before]:text-primary-pink"
                  dangerouslySetInnerHTML={{ __html: FULL_MOCK_PRODUCT.short_description }}
                />
              </div>

              {/* Attributes Section */}
              {FULL_MOCK_PRODUCT.attributes.length > 0 && (
                <div className="grid grid-cols-2 gap-6 p-6 bg-white border border-[#eaddcf]/50">
                  {FULL_MOCK_PRODUCT.attributes.map((attr, idx) => (
                    <div key={idx} className="space-y-1">
                      <span className="text-[9px] font-black text-emerald/30 uppercase tracking-widest">
                        {attr.name}
                      </span>
                      <div className="text-emerald font-black text-xs uppercase">
                        {selectedAttributes[attr.name]}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="mt-8 grid grid-cols-1 gap-4">
              <div className="flex items-center gap-4 text-emerald/50">
                <Truck size={16} className="text-primary-pink" />
                <span className="text-[10px] font-black uppercase tracking-widest">
                  Priority Delivery
                </span>
              </div>
              <div className="flex items-center gap-4 text-emerald/50">
                <ShieldCheck size={16} className="text-primary-pink" />
                <span className="text-[10px] font-black uppercase tracking-widest">
                  Authenticity Certified
                </span>
              </div>
            </div>
          </div>

          {/* Column 3: Action Sidebar */}
          <div className="w-full lg:w-[25%] p-8 bg-white/30 flex flex-col items-center">
            <div className="bg-white p-8 border border-[#eaddcf] w-full mb-6 shadow-xl shadow-emerald/5">
              <div className="mb-8 text-center">
                <div className="text-emerald/40 text-[10px] font-black uppercase mb-4 tracking-[0.2em]">
                  Quantity
                </div>
                <div className="flex items-center justify-between border border-[#eaddcf] p-1 bg-[#fff9f3]">
                  <button
                    onClick={() => setQuantity(Math.max(1, quantity - 1))}
                    className="w-10 h-10 flex items-center justify-center hover:bg-white transition-all disabled:opacity-20 text-emerald"
                    disabled={quantity <= 1}
                  >
                    <Minus size={14} />
                  </button>
                  <span className="font-black text-lg tabular-nums text-emerald">{quantity}</span>
                  <button
                    onClick={() => setQuantity(quantity + 1)}
                    className="w-10 h-10 flex items-center justify-center hover:bg-white transition-all text-emerald"
                  >
                    <Plus size={14} />
                  </button>
                </div>
              </div>

              {/* Options Selector */}
              <div className="mb-8 space-y-6">
                {FULL_MOCK_PRODUCT.attributes.map((attr, idx) => (
                  <div key={idx} className="space-y-3">
                    <span className="text-[10px] font-black text-emerald/40 uppercase tracking-[0.2em] block text-center">
                      Select {attr.name}
                    </span>
                    <div className="flex flex-wrap gap-2 justify-center">
                      {attr.terms.map((term, tIdx) => (
                        <button
                          key={tIdx}
                          onClick={() => handleAttributeSelect(attr.name, term.name)}
                          className={`px-4 py-2 text-[10px] font-black transition-all border uppercase tracking-widest
                                                        ${
                                                          selectedAttributes[attr.name] ===
                                                          term.name
                                                            ? 'border-emerald bg-emerald text-white shadow-lg'
                                                            : 'border-[#eaddcf] bg-white text-emerald hover:border-emerald'
                                                        }`}
                        >
                          {term.name}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>

              <div className="space-y-4">
                <AddToBasketButton
                  product={{
                    id: product.id,
                    name: FULL_MOCK_PRODUCT.name,
                    price: parseFloat(formatPrice(FULL_MOCK_PRODUCT.prices.price)),
                    image: FULL_MOCK_PRODUCT.images[0]?.src || '',
                  }}
                  quantity={quantity}
                  variant="outline"
                  className="w-full h-12 font-black text-[11px]"
                />
                <AddToWishlistButton
                  product={{
                    id: product.id,
                    name: FULL_MOCK_PRODUCT.name,
                    price: parseFloat(formatPrice(FULL_MOCK_PRODUCT.prices.price)),
                    image: FULL_MOCK_PRODUCT.images[0]?.src || '',
                  }}
                  className="w-full h-12"
                />
              </div>
            </div>

            <div className="mt-auto w-full">
              <Link
                href={`/product/${product.id}`}
                onClick={onClose}
                className="flex items-center justify-center w-full py-4 text-[10px] font-black text-emerald/40 hover:text-primary-pink transition-all uppercase tracking-[0.3em] underline underline-offset-8 decoration-[#eaddcf]"
              >
                View Full Details
              </Link>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
