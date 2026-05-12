'use client';

import React from 'react';
import { cn } from '@/lib/utils';

interface ViewAsSelectorProps {
  current: number;
  onChange: (cols: number) => void;
  className?: string;
}

const VIEW_OPTIONS = [
  { cols: 1, label: 'List' },
  { cols: 2, label: 'Grid 2' },
  { cols: 3, label: 'Grid 3' },
  { cols: 4, label: 'Grid 4' },
  { cols: 5, label: 'Grid 5' },
];

export default function ViewAsSelector({ current, onChange, className }: ViewAsSelectorProps) {
  // Thông số kỹ thuật "Shopify-style"
  const BAR_WIDTH = 4;
  const BAR_HEIGHT = 18;
  const GAP = 2; // Khoảng cách giữa các vạch
  const PADDING = 3;

  const getSvgWidth = (cols: number) => {
    if (cols === 1) return 20; // List view giữ 20px
    return cols * BAR_WIDTH + (cols - 1) * GAP;
  };

  return (
    <div className={cn('flex items-center gap-1 select-none', className)}>
      <span className="text-xs font-semibold text-primary-400 uppercase tracking-tight mr-1 sm:mr-2 hidden sm:inline">
        View as
      </span>

      <div className="flex items-center gap-1.5">
        {VIEW_OPTIONS.map((option) => {
          const isActive = current === option.cols;
          const svgWidth = getSvgWidth(option.cols);

          return (
            <button
              key={option.cols}
              onClick={() => onChange(option.cols)}
              title={option.label}
              style={{ width: `${svgWidth + PADDING * 2}px` }}
              className={cn(
                'h-6.5 p-0.75 border items-center justify-center relative cursor-pointer transition-colors duration-200 ',
                option.cols === 1
                  ? 'inline-flex'
                  : option.cols === 2
                    ? 'inline-flex md:hidden'
                    : 'hidden md:inline-flex',
                isActive
                  ? 'border-black border-1.5 z-10'
                  : 'border-gray-100 hover:border-primary-400 hover:text-primary-400',
              )}
            >
              <svg
                viewBox={`0 0 ${svgWidth} 20`}
                style={{ width: `${svgWidth}px`, height: '20px' }}
                className="block"
              >
                {option.cols === 1 ? (
                  /* Icon List: Cố định 20x20 */
                  <g fill={isActive ? '#000000' : '#bbbbbb'}>
                    <rect x="0" y="2" width="20" height="3.5" />
                    <rect x="0" y="8.25" width="20" height="3.5" />
                    <rect x="0" y="14.5" width="20" height="3.5" />
                  </g>
                ) : (
                  /* Icon Columns: Chiều rộng co giãn theo số thanh */
                  <g fill={isActive ? '#000000' : '#bbbbbb'}>
                    {Array.from({ length: option.cols }).map((_, i) => (
                      <rect
                        key={i}
                        x={i * (BAR_WIDTH + GAP)}
                        y={(20 - BAR_HEIGHT) / 2}
                        width={BAR_WIDTH}
                        height={BAR_HEIGHT}
                      />
                    ))}
                  </g>
                )}
              </svg>
            </button>
          );
        })}
      </div>
    </div>
  );
}
