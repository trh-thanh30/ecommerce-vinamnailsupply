'use client';

import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@repo/ui/dialog';
import { Button } from '@repo/ui/button';
import { Input } from '@repo/ui/input';
import { Label } from '@repo/ui/label';
import { shippingApi } from '@/app/api/shipping.api';
import { commonApi, type UkArea } from '@/app/api/common.api';
import { useCartStore } from '@/app/(shop)/store/useCartStore';
import { useDebounce } from '@/app/hooks/useDebounce';
import { Loader2, MapPin } from 'lucide-react';

interface CalculateShippingDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  orderValue: number;
}

export function CalculateShippingDialog({
  open,
  onOpenChange,
  orderValue,
}: CalculateShippingDialogProps) {
  const [country, setCountry] = useState('UK');
  const [area, setArea] = useState('');
  const [distance, setDistance] = useState<string>('0');
  const [isLoading, setIsLoading] = useState(false);
  const [isSearching, setIsSearching] = useState(false);
  const [suggestions, setSuggestions] = useState<UkArea[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);

  const debouncedArea = useDebounce(area, 500);
  const setShippingInfo = useCartStore((state) => state.setShippingInfo);

  useEffect(() => {
    const fetchSuggestions = async () => {
      // Only search for UK areas and query length >= 1
      if (debouncedArea.length < 1 || country !== 'UK' || debouncedArea.includes('(')) {
        if (!debouncedArea.includes('(')) {
          setSuggestions([]);
          setShowSuggestions(false);
        }
        return;
      }

      setIsSearching(true);
      try {
        const results = await commonApi.getUkAreas(debouncedArea);
        console.log(results.data);
        setSuggestions(results.data);
        setShowSuggestions(results.data.length > 0);
      } catch (error) {
        console.error('Failed to fetch UK areas', error);
      } finally {
        setIsSearching(false);
      }
    };

    fetchSuggestions();
  }, [debouncedArea, country]);

  const handleCalculate = async () => {
    setIsLoading(true);
    try {
      const distanceNum = parseFloat(distance);
      const fee = await shippingApi.calculateFee({
        country,
        area: area || undefined,
        distance: isNaN(distanceNum) ? undefined : distanceNum,
        orderValue,
      });
      setShippingInfo(fee, {
        country,
        area,
        distance: isNaN(distanceNum) ? undefined : distanceNum,
      });
      onOpenChange(false);
    } catch (error) {
      console.error('Failed to calculate shipping fee', error);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-160 p-6">
        <DialogHeader className="mb-4">
          <DialogTitle className="uppercase text-primary-400 text-lg font-bold tracking-tight">
            Calculate Shipping
          </DialogTitle>
        </DialogHeader>
        <div className="space-y-4 py-2">
          <div className="space-y-1.5">
            <Label
              htmlFor="country"
              className="uppercase text-[10px] font-bold text-zinc-400 tracking-widest"
            >
              Country
            </Label>
            <Input
              id="country"
              value={country}
              onChange={(e) => setCountry(e.target.value)}
              placeholder="e.g. UK"
              className="rounded-none border-zinc-200 focus:border-primary-400 transition-colors"
            />
          </div>
          <div className="space-y-1.5 relative">
            <Label
              htmlFor="area"
              className="uppercase text-[10px] font-bold text-zinc-400 tracking-widest"
            >
              Area / City
            </Label>
            <div className="relative">
              <Input
                id="area"
                value={area}
                onChange={(e) => {
                  setArea(e.target.value);
                  if (e.target.value === '') setShowSuggestions(false);
                }}
                onFocus={() => {
                  if (suggestions.length > 0) setShowSuggestions(true);
                }}
                placeholder="e.g. London"
                className="rounded-none border-zinc-200 focus:border-primary-400 transition-colors pr-10"
                autoComplete="off"
              />
              {isSearching && (
                <div className="absolute right-3 top-1/2 -translate-y-1/2">
                  <Loader2 className="h-4 w-4 animate-spin text-zinc-400" />
                </div>
              )}
            </div>

            {showSuggestions && (
              <div className="absolute z-50 w-full mt-1 bg-white border border-zinc-200 shadow-xl max-h-48 overflow-y-auto rounded-none">
                {suggestions.map((s, i) => (
                  <button
                    key={`${s.postcode}-${i}`}
                    type="button"
                    className="w-full text-left px-4 py-3 text-sm hover:bg-zinc-50 hover:cursor-pointer flex items-center gap-3 transition-colors border-b border-zinc-50 last:border-b-0"
                    onClick={() => {
                      setArea(`${s.admin_district} (${s.postcode})`);
                      setShowSuggestions(false);
                    }}
                  >
                    <MapPin className="h-4 w-4 text-primary-400 shrink-0" />
                    <div className="flex flex-col">
                      <span className="font-semibold text-zinc-900 leading-tight">
                        {s.admin_district}
                      </span>
                      <span className="text-zinc-400 text-[10px] font-bold uppercase tracking-tighter mt-0.5">
                        {s.postcode} • {s.region}
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
          <div className="space-y-1.5">
            <Label
              htmlFor="distance"
              className="uppercase text-[10px] font-bold text-zinc-400 tracking-widest"
            >
              Distance (km)
            </Label>
            <Input
              id="distance"
              type="number"
              value={distance}
              onChange={(e) => setDistance(e.target.value)}
              placeholder="0"
              className="rounded-none border-zinc-200 focus:border-primary-400 transition-colors"
            />
          </div>
        </div>
        <DialogFooter className="mt-6">
          <Button
            onClick={handleCalculate}
            disabled={isLoading}
            className="w-full bg-primary-400 hover:bg-primary-500 text-white uppercase text-xs font-bold py-6 rounded-none transition-all shadow-md active:scale-[0.98]"
          >
            {isLoading ? 'Calculating...' : 'Update Total'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
