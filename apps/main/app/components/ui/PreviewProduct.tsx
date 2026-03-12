'use client';

import React, { useState } from 'react';
import {
    Dialog,
    DialogContent,
    DialogTitle,
    DialogDescription,
} from '@repo/ui/dialog';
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
    const { zoomStyles, handleMouseMove, handleMouseEnter, handleMouseLeave, isZoomed } = useImageZoom();

    // Utilizing the full-rich mock data structure derived from products.json
    const mockGallery = FULL_MOCK_PRODUCT.images;
    const [activeImage, setActiveImage] = useState(mockGallery[0]?.src || product?.img || '');

    // State for selected attributes
    const [selectedAttributes, setSelectedAttributes] = useState<Record<string, string>>(() => {
        const initial: Record<string, string> = {};
        FULL_MOCK_PRODUCT.attributes.forEach(attr => {
            if (attr.terms[0]) {
                initial[attr.name] = attr.terms[0].name;
            }
        });
        return initial;
    });

    if (!product) return null;

    // Price Formatting Helper

    const handleAttributeSelect = (name: string, term: string) => {
        setSelectedAttributes(prev => ({
            ...prev,
            [name]: term
        }));
    };

    return (
        <Dialog open={isOpen} onOpenChange={onClose}>
            <DialogContent className="max-w-[90vw] w-full p-0 overflow-hidden bg-white border-none shadow-2xl rounded-3xl duration-1000 ease-[cubic-bezier(0.22,1,0.36,1)] data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=open]:fade-in-0 data-[state=closed]:fade-out-0 data-[state=open]:zoom-in-50 data-[state=closed]:zoom-out-95">
                <DialogTitle className="sr-only">Product Preview - {FULL_MOCK_PRODUCT.name}</DialogTitle>
                <DialogDescription className="sr-only">Detailed preview of {FULL_MOCK_PRODUCT.name} including images, price, and attributes.</DialogDescription>
                <div className="flex flex-col lg:flex-row h-full max-h-[92vh] lg:h-[85vh] min-h-[700px]">
                    {/* Column 1: Image Gallery (35%) */}
                    <div className="w-full lg:w-[40%] bg-zinc-50 relative border-r border-zinc-100 flex flex-row p-4 md:p-6 gap-6 overflow-hidden">
                        {/* Vertical Thumbnails List */}
                        <div className="flex flex-col gap-3 overflow-y-auto max-h-full pb-4 scrollbar-hide shrink-0">
                            {mockGallery.map((img, i) => (
                                <div
                                    key={i}
                                    onClick={() => setActiveImage(img.src)}
                                    className={`w-14 h-14 md:w-20 md:h-20 relative rounded-lg border-2 cursor-pointer transition-all duration-300 shadow-sm ${activeImage === img.src ? 'border-[#ff4747] scale-105' : 'border-white hover:border-zinc-300'}`}
                                >
                                    <Image src={img.src} alt={`thumbnail-${i}`} fill className="object-cover rounded-md p-1" />
                                </div>
                            ))}
                        </div>

                        {/* Main Image Container with Zoom */}
                        <div className="relative flex-1 bg-white rounded-2xl border border-zinc-100 overflow-hidden cursor-zoom-in group shadow-inner">
                            <div
                                className="relative w-full h-full transition-transform duration-300"
                                onMouseMove={handleMouseMove}
                                onMouseEnter={handleMouseEnter}
                                onMouseLeave={handleMouseLeave}
                            >
                                <div
                                    className="w-full h-full relative"
                                    style={zoomStyles}
                                >
                                    <Image
                                        src={activeImage}
                                        alt={product.productName}
                                        fill
                                        className="object-contain p-8"
                                        priority
                                    />
                                </div>
                            </div>

                            {/* Selection Badge / Sale Button */}
                            {product.originPrice > product.priceNow && (
                                <SaleBtn text={`-${Math.round(((product.originPrice - product.priceNow) / product.originPrice) * 100)}%`} />
                            )}

                            {/* Zoom Hint */}
                            {!isZoomed && (
                                <div className="absolute bottom-4 right-4 bg-black/10 backdrop-blur-sm px-3 py-1.5 rounded-full text-[10px] font-bold text-black/40 uppercase tracking-widest pointer-events-none">
                                    Hover to Zoom
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Column 2: Product Info (35%) */}
                    <div className="w-full lg:w-[35%] p-8 md:p-12 flex flex-col overflow-y-auto bg-white border-r border-zinc-100">
                        <div className="mb-6 flex items-center gap-2">
                            <span className="bg-zinc-100 text-zinc-900 px-3 py-1 rounded text-xs font-bold uppercase tracking-wider">Choice</span>
                            <span className="text-zinc-500 text-xs font-medium uppercase tracking-widest">{FULL_MOCK_PRODUCT.categories[0]?.name}</span>
                        </div>

                        <h2 className="text-xl md:text-2xl font-bold text-zinc-900 leading-tight mb-4 tracking-tight">
                            {FULL_MOCK_PRODUCT.name}
                        </h2>

                        <div className="flex items-center gap-4 mb-8">
                            <div className="flex items-center gap-1 text-[#ffb800]">
                                {[...Array(5)].map((_, i) => (
                                    <Star key={i} size={14} fill="currentColor" className={i < Math.floor(parseFloat(FULL_MOCK_PRODUCT.average_rating)) ? 'text-primary' : 'text-zinc-200'} />
                                ))}
                            </div>
                            <span className="text-zinc-900 font-bold text-xs">{FULL_MOCK_PRODUCT.average_rating}</span>
                            <span className="text-zinc-200 text-xs">|</span>
                            <span className="text-zinc-400 text-[11px] font-medium cursor-pointer hover:text-zinc-900 transition-colors">{FULL_MOCK_PRODUCT.review_count} Reviews</span>
                        </div>

                        <div className="mb-8 flex items-baseline gap-4">
                            <span className="text-4xl font-bold text-zinc-900 tracking-tight leading-none">
                                {FULL_MOCK_PRODUCT.prices.currency_symbol}{formatPrice(FULL_MOCK_PRODUCT.prices.price)}
                            </span>
                            {FULL_MOCK_PRODUCT.prices.regular_price !== FULL_MOCK_PRODUCT.prices.price && (
                                <div className="flex items-baseline gap-2">
                                    <span className="text-lg text-zinc-400 line-through font-medium">
                                        {FULL_MOCK_PRODUCT.prices.currency_symbol}{formatPrice(FULL_MOCK_PRODUCT.prices.regular_price)}
                                    </span>
                                </div>
                            )}
                        </div>

                        <div className="space-y-8 pt-8 border-t border-zinc-100">
                            {/* Short Description */}
                            <div className="space-y-4">
                                <h4 className="text-[11px] font-bold text-zinc-900 uppercase tracking-wider">Description</h4>
                                <div
                                    className="text-zinc-600 leading-relaxed text-sm font-normal
                                        [&_p]:mb-4 [&_ul]:space-y-2 [&_ul]:mb-4 [&_li]:relative [&_li]:pl-6 
                                        [&_li::before]:content-['•'] [&_li::before]:absolute [&_li::before]:left-0 [&_li::before]:text-zinc-400"
                                    dangerouslySetInnerHTML={{ __html: FULL_MOCK_PRODUCT.short_description }}
                                />
                            </div>

                            {/* Attributes Section */}
                            {FULL_MOCK_PRODUCT.attributes.length > 0 && (
                                <div className="grid grid-cols-2 gap-6 p-6 bg-zinc-50 rounded-2xl border border-zinc-100">
                                    {FULL_MOCK_PRODUCT.attributes.map((attr, idx) => (
                                        <div key={idx} className="space-y-1">
                                            <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider">{attr.name}</span>
                                            <div className="text-zinc-900 font-bold text-xs">
                                                {selectedAttributes[attr.name]}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>

                        <div className="mt-8 grid grid-cols-1 gap-4">
                            <div className="flex items-center gap-4 text-zinc-500">
                                <Truck size={16} />
                                <span className="text-xs">Global Priority Logistics</span>
                            </div>
                            <div className="flex items-center gap-4 text-zinc-500">
                                <ShieldCheck size={16} />
                                <span className="text-xs">Authenticity Certified</span>
                            </div>
                        </div>
                    </div>

                    {/* Column 3: Action Sidebar (25%) */}
                    <div className="w-full lg:w-[25%] p-8 bg-zinc-50/50 flex flex-col items-center">
                        <div className="bg-white rounded-3xl p-6 shadow-sm border border-zinc-100 w-full mb-6">
                            <div className="mb-8">
                                <div className="text-zinc-500 text-[11px] font-bold uppercase mb-4 tracking-wider text-center">Quantity</div>
                                <div className="flex items-center justify-between border border-zinc-200 rounded-xl p-1 bg-white">
                                    <button
                                        onClick={() => setQuantity(Math.max(1, quantity - 1))}
                                        className="w-10 h-10 flex items-center justify-center hover:bg-zinc-50 transition-all rounded-lg disabled:opacity-20"
                                        disabled={quantity <= 1}
                                    >
                                        <Minus size={14} className="text-zinc-600" />
                                    </button>
                                    <span className="font-bold text-lg tabular-nums text-zinc-900">{quantity}</span>
                                    <button
                                        onClick={() => setQuantity(quantity + 1)}
                                        className="w-10 h-10 flex items-center justify-center hover:bg-zinc-50 transition-all rounded-lg"
                                    >
                                        <Plus size={14} className="text-zinc-600" />
                                    </button>
                                </div>
                            </div>

                            {/* Options Selector */}
                            <div className="mb-8 space-y-6">
                                {FULL_MOCK_PRODUCT.attributes.map((attr, idx) => (
                                    <div key={idx} className="space-y-3">
                                        <div className="flex justify-between items-center">
                                            <span className="text-[11px] font-bold text-zinc-900 uppercase tracking-wider">{attr.name}</span>
                                        </div>
                                        <div className="flex flex-wrap gap-2">
                                            {attr.terms.map((term, tIdx) => (
                                                <button
                                                    key={tIdx}
                                                    onClick={() => handleAttributeSelect(attr.name, term.name)}
                                                    className={`px-3 py-1.5 rounded-lg text-[11px] font-bold transition-all border 
                                                        ${selectedAttributes[attr.name] === term.name
                                                            ? 'border-zinc-900 bg-zinc-900 text-white'
                                                            : 'border-zinc-200 bg-white text-zinc-600 hover:border-zinc-400'}`}
                                                >
                                                    {term.name}
                                                </button>
                                            ))}
                                        </div>
                                    </div>
                                ))}
                            </div>

                            <div className="space-y-3">
                                <AddToBasketButton
                                    product={{
                                        id: product.id,
                                        name: FULL_MOCK_PRODUCT.name,
                                        price: parseFloat(formatPrice(FULL_MOCK_PRODUCT.prices.price)),
                                        image: FULL_MOCK_PRODUCT.images[0]?.src || '',
                                    }}
                                    quantity={quantity}
                                    variant="outline"
                                    className="w-full h-11 font-bold rounded-none"
                                />
                                <AddToWishlistButton
                                    product={{
                                        id: product.id,
                                        name: FULL_MOCK_PRODUCT.name,
                                        price: parseFloat(formatPrice(FULL_MOCK_PRODUCT.prices.price)),
                                        image: FULL_MOCK_PRODUCT.images[0]?.src || '',
                                    }}
                                    className="w-full h-11"
                                />
                            </div>
                        </div>

                        <div className="mt-auto w-full">
                            <Link
                                href={`/product/${product.id}`}
                                onClick={onClose}
                                className="flex items-center justify-center w-full py-4 text-xs font-bold text-zinc-400 hover:text-zinc-900 transition-all underline underline-offset-4 decoration-zinc-200"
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
