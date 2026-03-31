'use client';

import { X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';

export interface AdvancedFilters {
  finishes: string[];
  sizes: string[];
  inStockOnly: boolean;
}

interface MoreFiltersSidebarProps {
  isOpen: boolean;
  onClose: () => void;
  initialFilters: AdvancedFilters;
  onApply: (filters: AdvancedFilters) => void;
}

const FINISH_OPTIONS = [
  { label: 'Matte', value: 'matte' },
  { label: 'Glossy', value: 'glossy' },
  { label: 'Glitter', value: 'glitter' },
  { label: 'Metallic', value: 'metallic' },
  { label: 'Neon', value: 'neon' },
];

const SIZE_OPTIONS = [
  { label: '7ml (Mini)', value: '7ml' },
  { label: '15ml (Standard)', value: '15ml' },
  { label: '120ml (Refill)', value: '120ml' },
];

export default function MoreFiltersSidebar({
  isOpen,
  onClose,
  initialFilters,
  onApply,
}: MoreFiltersSidebarProps) {
  const [localFilters, setLocalFilters] = useState<AdvancedFilters>(initialFilters);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Sync local state when sidebar opens
  useEffect(() => {
    if (isOpen) {
      setLocalFilters(initialFilters);
    }
  }, [isOpen, initialFilters]);

  const handleToggleFinish = (value: string) => {
    setLocalFilters((prev) => {
      const isSelected = prev.finishes.includes(value);
      return {
        ...prev,
        finishes: isSelected ? prev.finishes.filter((v) => v !== value) : [...prev.finishes, value],
      };
    });
  };

  const handleToggleSize = (value: string) => {
    setLocalFilters((prev) => {
      const isSelected = prev.sizes.includes(value);
      return {
        ...prev,
        sizes: isSelected ? prev.sizes.filter((v) => v !== value) : [...prev.sizes, value],
      };
    });
  };

  const handleApply = () => {
    onApply(localFilters);
    onClose();
  };

  const handleClear = () => {
    setLocalFilters({ finishes: [], sizes: [], inStockOnly: false });
  };

  if (!isOpen || !mounted) return null;

  return createPortal(
    <>
      {/* Overlay */}
      <div
        className="fixed inset-0 z-101 bg-black/30 backdrop-blur-sm transition-opacity"
        onClick={onClose}
      />

      {/* Sidebar */}
      <div className="fixed inset-y-0 left-0 z-110 w-full max-w-sm bg-white shadow-2xl flex flex-col animate-in slide-in-from-left duration-300">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-zinc-100">
          <h2 className="text-lg font-black text-zinc-900 uppercase tracking-wide">More Filters</h2>
          <button
            onClick={onClose}
            className="p-2 -mr-2 text-zinc-400 hover:text-zinc-900 hover:bg-zinc-50 rounded-full transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-8">
          {/* Finish Section */}
          <div>
            <h3 className="text-sm font-semibold text-zinc-900 mb-4 uppercase tracking-wider">
              Finish
            </h3>
            <div className="space-y-3">
              {FINISH_OPTIONS.map((option) => {
                const isSelected = localFilters.finishes.includes(option.value);
                return (
                  <div
                    key={option.value}
                    className="flex items-center gap-3 cursor-pointer group"
                    onClick={() => handleToggleFinish(option.value)}
                  >
                    <div
                      className={`w-5 h-5 rounded border flex items-center justify-center transition-colors
                      ${isSelected ? 'bg-zinc-900 border-zinc-900 text-white' : 'border-zinc-300 bg-white group-hover:border-zinc-400'}
                    `}
                    >
                      {isSelected && (
                        <svg
                          className="w-3.5 h-3.5"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="3"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        >
                          <polyline points="20 6 9 17 4 12" />
                        </svg>
                      )}
                    </div>
                    <span className="text-sm text-zinc-700 group-hover:text-zinc-900">
                      {option.label}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Size Section */}
          <div>
            <h3 className="text-sm font-semibold text-zinc-900 mb-4 uppercase tracking-wider">
              Size
            </h3>
            <div className="space-y-3">
              {SIZE_OPTIONS.map((option) => {
                const isSelected = localFilters.sizes.includes(option.value);
                return (
                  <div
                    key={option.value}
                    className="flex items-center gap-3 cursor-pointer group"
                    onClick={() => handleToggleSize(option.value)}
                  >
                    <div
                      className={`w-5 h-5 rounded border flex items-center justify-center transition-colors
                      ${isSelected ? 'bg-zinc-900 border-zinc-900 text-white' : 'border-zinc-300 bg-white group-hover:border-zinc-400'}
                    `}
                    >
                      {isSelected && (
                        <svg
                          className="w-3.5 h-3.5"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="3"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        >
                          <polyline points="20 6 9 17 4 12" />
                        </svg>
                      )}
                    </div>
                    <span className="text-sm text-zinc-700 group-hover:text-zinc-900">
                      {option.label}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Availability Section */}
          <div>
            <h3 className="text-sm font-semibold text-zinc-900 mb-4 uppercase tracking-wider">
              Availability
            </h3>
            <label className="flex items-center justify-between cursor-pointer group">
              <span className="text-sm text-zinc-700 group-hover:text-zinc-900">In Stock Only</span>
              <div
                className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${localFilters.inStockOnly ? 'bg-primary-400' : 'bg-zinc-300'}`}
                onClick={(e) => {
                  e.preventDefault();
                  setLocalFilters((prev) => ({ ...prev, inStockOnly: !prev.inStockOnly }));
                }}
              >
                <span
                  className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${localFilters.inStockOnly ? 'translate-x-6' : 'translate-x-1'}`}
                />
              </div>
            </label>
          </div>
        </div>

        {/* Footer */}
        <div className="p-6 border-t border-zinc-100 bg-zinc-50 flex items-center justify-between gap-4">
          <button
            onClick={handleClear}
            className="px-4 py-2.5 text-sm font-semibold text-zinc-500 hover:text-zinc-900 transition-colors"
          >
            Clear all
          </button>
          <button
            onClick={handleApply}
            className="flex-1 bg-zinc-900 text-white py-2.5 rounded-xl text-sm font-semibold hover:bg-zinc-800 transition-all active:scale-95 shadow-lg shadow-zinc-900/20"
          >
            Apply Filters
          </button>
        </div>
      </div>
    </>,
    document.body,
  );
}
