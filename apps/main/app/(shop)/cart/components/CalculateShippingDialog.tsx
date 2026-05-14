'use client';

import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@repo/ui/dialog';
import { Button } from '@repo/ui/button';
import { Input } from '@repo/ui/input';
import { Label } from '@repo/ui/label';
import {
  shippingApi,
  type ShippingQuoteCartItem,
  type ShippingQuoteOption,
} from '@/app/api/shipping.api';
import { useCartStore } from '@/app/(shop)/store/useCartStore';
import { Loader2, Truck } from 'lucide-react';

interface CalculateShippingDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  cartItems: ShippingQuoteCartItem[];
  subtotal: number;
}

export function CalculateShippingDialog({
  open,
  onOpenChange,
  cartItems,
  subtotal,
}: CalculateShippingDialogProps) {
  const [postcode, setPostcode] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [options, setOptions] = useState<ShippingQuoteOption[]>([]);
  const [errorMessage, setErrorMessage] = useState('');
  const setShippingInfo = useCartStore((state) => state.setShippingInfo);
  const selectedCartItems = cartItems.filter((item) => item.is_selected !== false);

  const handleCalculate = async () => {
    if (!postcode.trim()) {
      setErrorMessage('Enter a UK postcode');
      return;
    }

    setIsLoading(true);
    setErrorMessage('');
    try {
      const quote = await shippingApi.getQuote({
        postcode,
        subtotal,
        cartItems,
      });

      if (quote.options.length === 0) {
        setOptions([]);
        setErrorMessage('No shipping service is available for these items and postcode.');
        return;
      }

      setOptions(quote.options);
    } catch (error) {
      console.error('Failed to calculate shipping fee', error);
      setErrorMessage('Could not calculate shipping for this postcode.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSelectOption = (option: ShippingQuoteOption) => {
    setShippingInfo(option.total_price, {
      country: 'UK',
      postcode: postcode.trim().toUpperCase(),
      serviceName: option.service.name,
      carrierName: option.carrier.name,
    });
    onOpenChange(false);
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
              htmlFor="postcode"
              className="uppercase text-[10px] font-bold text-zinc-400 tracking-widest"
            >
              UK Postcode
            </Label>
            <Input
              id="postcode"
              value={postcode}
              onChange={(e) => {
                setPostcode(e.target.value);
                setOptions([]);
                setErrorMessage('');
              }}
              placeholder="e.g. SW1A 1AA"
              className="rounded-none border-zinc-200 focus:border-primary-400 transition-colors"
            />
          </div>

          {errorMessage && <p className="text-xs font-medium text-red-500">{errorMessage}</p>}

          {options.length > 0 && (
            <div className="space-y-2 border-t border-zinc-100 pt-4">
              {options.map((option) => (
                <button
                  key={option.service.id}
                  type="button"
                  className="flex w-full items-center justify-between gap-4 border border-zinc-200 px-4 py-3 text-left transition-colors hover:border-primary-400 hover:bg-zinc-50"
                  onClick={() => handleSelectOption(option)}
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <Truck className="h-4 w-4 shrink-0 text-primary-400" />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-zinc-900">
                        {option.carrier.name} · {option.service.name}
                      </p>
                      <p className="text-[10px] font-medium uppercase tracking-wide text-zinc-400">
                        {option.parcel_rates.length} parcel group(s)
                      </p>
                    </div>
                  </div>
                  <span className="shrink-0 text-sm font-bold text-zinc-900">
                    {option.total_price === 0 ? 'Free' : `£${option.total_price.toFixed(2)}`}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
        <DialogFooter className="mt-6">
          <Button
            onClick={handleCalculate}
            disabled={isLoading || selectedCartItems.length === 0}
            className="w-full bg-primary-400 hover:bg-primary-500 text-white uppercase text-xs font-bold py-6 rounded-none transition-all shadow-md active:scale-[0.98]"
          >
            {isLoading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Calculating...
              </>
            ) : (
              'Get Shipping Options'
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
