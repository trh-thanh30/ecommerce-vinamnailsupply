'use client';

import { useBrands } from '@/app/features/brands/hooks/use-brands';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@repo/ui/select';
import { useMemo } from 'react';

interface BrandSelectProps {
  value?: string | null;
  onChange: (value: string | null) => void;
  placeholder?: string;
  'aria-invalid'?: boolean;
  disabled?: boolean;
}

export function BrandSelect({
  value,
  onChange,
  placeholder = 'Select Brand',
  'aria-invalid': ariaInvalid,
  disabled = false,
}: BrandSelectProps) {
  const { data: pageData, isLoading } = useBrands({ limit: 1000 }); // fetch relatively large amount for dropdown or implement search

  const brands = useMemo(() => {
    return pageData?.data || [];
  }, [pageData]);

  const selectedName = useMemo(() => {
    return brands.find((brand) => brand.id === value)?.name;
  }, [brands, value]);

  return (
    <Select
      value={value || 'none'}
      onValueChange={(val) => onChange(val === 'none' ? null : val)}
      disabled={isLoading || disabled}
    >
      <SelectTrigger className="w-full" aria-invalid={ariaInvalid}>
        <SelectValue placeholder={placeholder}>{selectedName || placeholder}</SelectValue>
      </SelectTrigger>
      <SelectContent className="max-h-75">
        <SelectItem value="none" className="font-medium text-muted-foreground italic">
          {placeholder}
        </SelectItem>
        {!isLoading &&
          brands.map((brand) => (
            <SelectItem key={brand.id} value={brand.id} className="cursor-pointer py-2">
              <span className="truncate text-sm font-medium">{brand.name}</span>
            </SelectItem>
          ))}
      </SelectContent>
    </Select>
  );
}
