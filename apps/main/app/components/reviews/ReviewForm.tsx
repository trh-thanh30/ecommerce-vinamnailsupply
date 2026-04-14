'use client';

import { useState } from 'react';
import { Send, X, Camera } from 'lucide-react';
import Image from 'next/image';
import StarRating from '../ui/StarRating';

export default function ReviewForm({ onCancel }: { onCancel?: () => void }) {
  const [rating, setRating] = useState(0);
  const [title, setTitle] = useState('');
  const [comment, setComment] = useState('');
  const [images, setImages] = useState<File[]>([]);
  const [previews, setPreviews] = useState<string[]>([]);

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const files = Array.from(e.target.files);
      setImages((prev) => [...prev, ...files]);

      const newPreviews = files.map((file) => URL.createObjectURL(file));
      setPreviews((prev) => [...prev, ...newPreviews]);
    }
  };

  const removeImage = (index: number) => {
    setImages((prev) => prev.filter((_, i) => i !== index));
    setPreviews((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    console.log({ rating, title, comment, images });
    alert('Review submitted successfully (Mock)!');
    onCancel?.();
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="bg-white p-6 md:p-10 flex flex-col gap-8 transition-all"
    >
      <div className="flex flex-col gap-2 border-b border-zinc-100 pb-6">
        <h3 className="text-xl md:text-2xl font-bold uppercase tracking-tight text-primary-400 text-center">
          Write a Review
        </h3>
        <p className="text-xs font-semibold text-zinc-400 uppercase tracking-widest text-center">
          Share your experience with our community
        </p>
      </div>

      <div className="space-y-8 max-w-2xl mx-auto w-full">
        {/* Rating Section */}
        <div className="flex flex-col items-center gap-3">
          <label className="text-xs font-semibold text-primary-400 uppercase tracking-widest">
            Select Rating
          </label>
          <StarRating rating={rating} max={5} size={28} interactive onChange={setRating} />
        </div>

        <div className="grid grid-cols-1 gap-8">
          <div className="space-y-2">
            <label className="text-xs font-semibold text-primary-400 uppercase tracking-widest">
              Review Title
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Give your review a title"
              className="w-full px-4 py-4 border-b-2 border-zinc-100 focus:border-primary-400 outline-none transition-all text-sm font-semibold text-zinc-900 bg-transparent"
            />
          </div>

          <div className="space-y-2">
            <label className="text-xs font-semibold text-primary-400 uppercase tracking-widest">
              Message
            </label>
            <textarea
              rows={5}
              required
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Start writing here..."
              className="w-full px-4 py-4 border-b-2 border-zinc-100 focus:border-primary-400 outline-none transition-all text-sm font-medium text-zinc-700 bg-transparent resize-none"
            />
          </div>
          <div className="space-y-4">
            <label className="text-xs font-semibold text-primary-400 uppercase tracking-widest block">
              Upload Photos
            </label>
            <div className="flex flex-wrap gap-4">
              {previews.map((preview, index) => (
                <div
                  key={index}
                  className="relative w-20 h-20 md:w-24 md:h-24 bg-zinc-50 border border-zinc-100 group"
                >
                  <Image src={preview} alt="Preview" fill className="object-cover" unoptimized />
                  <button
                    type="button"
                    onClick={() => removeImage(index)}
                    className="absolute -top-2 -right-2 bg-white text-zinc-400 hover:text-red-500 rounded-full p-1 shadow-md border border-zinc-100 transition-colors cursor-pointer"
                  >
                    <X size={12} />
                  </button>
                </div>
              ))}
              <label className="w-20 h-20 md:w-24 md:h-24 border-2 border-dashed border-zinc-200 hover:border-primary-400 hover:bg-primary-50/10 cursor-pointer flex flex-col items-center justify-center gap-1 transition-all rounded-none group">
                <Camera
                  size={20}
                  className="text-zinc-400 group-hover:text-primary-400 transition-colors"
                />
                <span className="text-[10px] font-bold text-zinc-400 group-hover:text-primary-400 uppercase tracking-widest">
                  Add Photo
                </span>
                <input
                  type="file"
                  multiple
                  accept="image/*"
                  onChange={handleImageChange}
                  className="hidden"
                />
              </label>
            </div>
            <p className="text-[10px] text-zinc-400 font-medium">
              Optional: Share photos of the product and results. (Max 5 photos)
            </p>
          </div>
        </div>
      </div>

      <div className="flex flex-col md:flex-row items-center justify-center gap-8 pt-8 border-t border-zinc-100">
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="text-xs font-semibold uppercase tracking-widest text-zinc-400 hover:text-primary-500 transition-colors cursor-pointer"
          >
            Cancel
          </button>
        )}
        <button
          type="submit"
          className="bg-primary-400 text-white px-12 h-12 text-xs font-semibold uppercase tracking-widest hover:bg-primary-500 transition-all active:scale-[0.95] flex items-center justify-center gap-3 rounded-none shadow-lg shadow-primary-400/20 cursor-pointer"
        >
          <Send size={16} />
          Submit Review
        </button>
      </div>
    </form>
  );
}
