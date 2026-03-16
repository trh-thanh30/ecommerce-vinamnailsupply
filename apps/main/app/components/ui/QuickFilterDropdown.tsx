'use client';

import React, { useState, useRef, useEffect } from 'react';
import { ChevronDown, X } from 'lucide-react';

export interface FilterOption {
  label: string;
  value: string;
  colorHex?: string; // Optional for color filters
}

interface QuickFilterDropdownProps {
  label: string;
  options: FilterOption[];
  selectedValue: string | null;
  onSelect: (value: string | null) => void;
  isColorMode?: boolean;
}

export default function QuickFilterDropdown({
  label,
  options,
  selectedValue,
  onSelect,
  isColorMode = false,
}: QuickFilterDropdownProps) {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Close dropdown when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSelect = (value: string) => {
    onSelect(value === selectedValue ? null : value);
    setIsOpen(false); // Auto-close on selection
  };

  const handleClear = (e: React.MouseEvent) => {
    e.stopPropagation();
    onSelect(null);
  };

  const activeOption = options.find((o) => o.value === selectedValue);

  return (
    <div className="relative inline-block text-left" ref={dropdownRef}>
      {/* Trigger Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className={`inline-flex items-center justify-center gap-1.5 rounded-full border px-4 py-1.5 text-xs font-semibold transition-all shadow-sm
          ${
            selectedValue
              ? 'border-zinc-900 bg-zinc-900 text-white hover:bg-zinc-800' // Active state
              : 'border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50 hover:border-zinc-300' // Normal state
          }
        `}
      >
        {selectedValue ? (
          <>
            <span className="flex items-center gap-1.5">
              {isColorMode && activeOption?.colorHex && (
                <span
                  className="w-3 h-3 rounded-full border border-zinc-200"
                  style={{ backgroundColor: activeOption.colorHex }}
                />
              )}
              {activeOption?.label || label}
            </span>
            <div
              className="ml-1 -mr-1.5 p-0.5 rounded-full hover:bg-white/20 transition-colors"
              onClick={handleClear}
            >
              <X size={12} className="cursor-pointer" />
            </div>
          </>
        ) : (
          <>
            {label}
            <ChevronDown size={14} className="text-zinc-400" />
          </>
        )}
      </button>

      {/* Dropdown Content */}
      {isOpen && (
        <div className="absolute left-0 z-50 mt-2 w-56 origin-top-left rounded-xl bg-white p-1.5 shadow-xl ring-1 ring-black/5 focus:outline-none animate-in fade-in slide-in-from-top-2 duration-200">
          <div className="max-h-60 overflow-y-auto scrollbar-thin scrollbar-thumb-zinc-200 space-y-0.5 p-1">
            {options.map((option) => (
              <button
                key={option.value}
                onClick={() => handleSelect(option.value)}
                className={`flex w-full items-center gap-3 rounded-lg px-2.5 py-2 text-sm transition-colors group
                  ${selectedValue === option.value ? 'bg-zinc-50 text-zinc-900 font-semibold' : 'text-zinc-600 hover:bg-zinc-50 hover:text-zinc-900'}
                `}
              >
                {isColorMode && option.colorHex ? (
                  <div
                    className="relative w-5 h-5 rounded-full border border-zinc-200 shadow-sm shrink-0 flex items-center justify-center overflow-hidden"
                    style={{ backgroundColor: option.colorHex }}
                  >
                    {selectedValue === option.value && (
                      <div
                        className={`absolute inset-0 flex items-center justify-center bg-black/20`}
                      >
                        <svg
                          className="h-3 w-3 text-white"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="4"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        >
                          <polyline points="20 6 9 17 4 12"></polyline>
                        </svg>
                      </div>
                    )}
                  </div>
                ) : (
                  <div
                    className={`w-4 h-4 rounded-full border shrink-0 flex items-center justify-center transition-all
                    ${
                      selectedValue === option.value
                        ? 'border-zinc-900 bg-zinc-900'
                        : 'border-zinc-300 bg-white group-hover:border-zinc-400'
                    }
                  `}
                  >
                    {selectedValue === option.value && (
                      <svg
                        className="h-2.5 w-2.5 text-white"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="4"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <polyline points="20 6 9 17 4 12"></polyline>
                      </svg>
                    )}
                  </div>
                )}
                <span className="truncate">{option.label}</span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
