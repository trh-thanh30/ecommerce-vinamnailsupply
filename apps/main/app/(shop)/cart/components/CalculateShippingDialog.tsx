'use client';

import {
  shippingApi,
  type ShippingQuoteCartItem,
  type ShippingQuoteOption,
} from '@/app/api/shipping.api';
import { Button } from '@repo/ui/button';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@repo/ui/dialog';
import { Input } from '@repo/ui/input';
import { Label } from '@repo/ui/label';
import { Loader2, MapPin, Truck } from 'lucide-react';
import React, { useState } from 'react';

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

      if (quote.missing_shipping_items?.length) {
        setOptions([]);
        setErrorMessage(
          'Shipping cannot be estimated because some selected products are missing weight or dimensions.',
        );
        return;
      }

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

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[calc(100vh-1.5rem)] w-[calc(100vw-1.5rem)] overflow-hidden rounded-none border-zinc-100 p-0 sm:max-w-125">
        <DialogHeader className="border-b border-zinc-100 px-5 py-4 text-left sm:px-6">
          <div className="flex items-center gap-3 pr-8">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center border border-primary-100 bg-primary-50 text-primary-400">
              <Truck className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <DialogTitle className="text-base font-medium uppercase tracking-tight text-primary-400">
                Estimate Shipping
              </DialogTitle>
              <p className="mt-1 text-xs font-medium text-zinc-400">
                Check available services before checkout.
              </p>
            </div>
          </div>
        </DialogHeader>

        <div className="max-h-[calc(100vh-12rem)] space-y-4 overflow-y-auto px-5 py-5 sm:px-6">
          <div className="space-y-1.5">
            <Label
              htmlFor="postcode"
              className="text-xs font-medium uppercase tracking-widest text-zinc-400"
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
              className="h-12 rounded-none border-zinc-200 bg-zinc-50 px-3 text-base font-medium uppercase transition-colors focus:border-primary-500 focus:ring-1 focus:ring-primary-500/20 focus-visible:border-primary-500 focus-visible:ring-1 focus-visible:ring-primary-500/20 sm:text-sm"
            />
          </div>

          {errorMessage && (
            <p className="border border-red-100 bg-red-50 px-3 py-2 text-xs font-medium text-red-500">
              {errorMessage}
            </p>
          )}

          {options.length > 0 && (
            <div className="space-y-3 border-t border-zinc-100 pt-4">
              {options.map((option) => (
                <div
                  key={option.service.id}
                  className="grid w-full grid-cols-[minmax(0,1fr)_4.5rem] items-center gap-3 border border-zinc-200 px-4 py-3 text-left sm:grid-cols-[minmax(0,1fr)_5rem]"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <Truck className="h-4 w-4 shrink-0 text-primary-400" />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-zinc-900">
                        {option.carrier.name} - {option.service.name}
                      </p>
                      <p className="text-[10px] font-medium uppercase tracking-wide text-zinc-400">
                        {option.parcel_rates.length} parcel group(s)
                      </p>
                    </div>
                  </div>
                  <span className="w-[4.5rem] shrink-0 text-right text-sm font-medium text-primary-400 sm:w-20">
                    {option.total_price === 0 ? 'Free' : `£${option.total_price.toFixed(2)}`}
                  </span>
                </div>
              ))}
              <p className="flex gap-2 text-[11px] font-medium leading-relaxed text-zinc-400">
                <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary-300" />
                These rates are estimates. Final shipping method and price are selected during
                checkout after the full delivery address is entered.
              </p>
            </div>
          )}
        </div>

        <DialogFooter className="border-t border-zinc-100 bg-white p-5 sm:p-6">
          <Button
            onClick={handleCalculate}
            disabled={isLoading || selectedCartItems.length === 0}
            className="h-12 w-full rounded-none bg-primary-400 text-xs font-medium uppercase text-white shadow-md transition-all hover:bg-primary-500 active:scale-[0.98]"
          >
            {isLoading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Estimating...
              </>
            ) : (
              'Get Shipping Estimates'
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
