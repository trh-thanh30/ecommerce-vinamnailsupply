import type {
  OfflineCustomerErrors,
  OfflineCustomerState,
} from '@/app/features/orders/admin-create/types';
import { http, useClickOutside, useDebounce } from '@repo/shared';
import { Button } from '@repo/ui/button';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@repo/ui/dialog';
import { Input } from '@repo/ui/input';
import { Label } from '@repo/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@repo/ui/select';
import { Textarea } from '@repo/ui/textarea';
import { Loader2, MapPin, Plus, Search } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { ErrorText, Field } from './form-controls';

interface AddressSearchResult {
  display_name: string;
  address_line1: string;
  address_line2: string;
  city: string;
  state: string;
  postal_code: string;
  country: string;
}

export function QuickCreateCustomerDialog({
  open,
  addressRequired,
  value,
  errors,
  onOpenChange,
  onChange,
  onSubmit,
}: {
  open: boolean;
  addressRequired: boolean;
  value: OfflineCustomerState;
  errors?: OfflineCustomerErrors;
  onOpenChange: (open: boolean) => void;
  onChange: (value: OfflineCustomerState) => void;
  onSubmit: () => void;
}) {
  const setValue = <Key extends keyof OfflineCustomerState>(
    key: Key,
    nextValue: OfflineCustomerState[Key],
  ) => onChange({ ...value, [key]: nextValue });

  const [searchQuery, setSearchQuery] = useState('');
  const [suggestions, setSuggestions] = useState<AddressSearchResult[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const searchRef = useRef<HTMLDivElement>(null);
  const debouncedSearchQuery = useDebounce(searchQuery, 500);

  useClickOutside(searchRef, () => {
    setShowSuggestions(false);
  });

  useEffect(() => {
    if (!open) {
      setSearchQuery('');
      setSuggestions([]);
    }
  }, [open]);

  useEffect(() => {
    if (debouncedSearchQuery.length < 0) {
      setSuggestions([]);
      return;
    }

    const search = async () => {
      setIsSearching(true);
      try {
        const response = await http.get<{ data: AddressSearchResult[] }>(
          `/address/search?q=${encodeURIComponent(debouncedSearchQuery)}`,
        );
        setSuggestions(response.data.data || []);
        setShowSuggestions(true);
      } catch (error) {
        console.error('Failed to search address:', error);
      } finally {
        setIsSearching(false);
      }
    };

    search();
  }, [debouncedSearchQuery]);

  const handleSelectSuggestion = (suggestion: AddressSearchResult) => {
    onChange({
      ...value,
      address: suggestion.address_line1,
      address_line2: suggestion.address_line2 || '',
      city: suggestion.city,
      state: suggestion.state || '',
      postcode: suggestion.postal_code,
      country: suggestion.country === 'GB' ? 'United Kingdom' : suggestion.country,
    });
    setShowSuggestions(false);
    setSearchQuery(suggestion.display_name);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger asChild>
        <Button type="button" variant="outline" className="w-full gap-2">
          <Plus className="h-4 w-4" />
          Quick Create Customer
        </Button>
      </DialogTrigger>
      <DialogContent className="flex h-dvh max-h-dvh w-screen max-w-none flex-col gap-0 overflow-hidden rounded-none border-0 p-0 sm:h-auto sm:max-h-[90vh] sm:w-[calc(100vw-2rem)] sm:max-w-2xl sm:rounded-lg sm:border">
        <DialogHeader className="shrink-0 border-b bg-muted/20 px-4 pb-3 pr-12 pt-5 text-left sm:px-6">
          <DialogTitle className="text-base font-semibold leading-6">
            Quick Create Customer
          </DialogTitle>
        </DialogHeader>

        <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4 sm:px-6">
          <h4 className="text-base font-medium mb-4">Customer Information</h4>
          <div className="grid gap-4 md:grid-cols-2">
            <Field
              label="Full name *"
              value={value.full_name}
              error={errors?.full_name}
              placeholder="Jane Doe"
              onChange={(v) => setValue('full_name', v)}
            />
            <Field
              label="Email"
              value={value.email}
              error={errors?.email}
              placeholder="jane@example.com"
              onChange={(v) => setValue('email', v)}
            />
            <Field
              label="Phone"
              value={value.phone}
              error={errors?.phone}
              placeholder="+44 7000 000000"
              onChange={(v) => setValue('phone', v)}
            />
            <div>
              <Label>Customer tier</Label>
              <Select
                value={value.customer_tier}
                onValueChange={(v) => setValue('customer_tier', v as 'MEMBER' | 'WHOLESALE')}
              >
                <SelectTrigger className="mt-1">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="MEMBER">Member</SelectItem>
                  <SelectItem value="WHOLESALE">Wholesale</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="md:col-span-2 relative" ref={searchRef}>
              <hr className="mb-4" />
              <div className="mb-4 flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
                <div>
                  <h4 className="text-base font-medium">Shipping Address</h4>
                  {!addressRequired ? (
                    <p className="text-xs text-muted-foreground">
                      Optional for in-store pickup. Fill this only if you want to save an address.
                    </p>
                  ) : null}
                </div>
                {!addressRequired ? (
                  <span className="w-fit rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700">
                    Optional
                  </span>
                ) : null}
              </div>
              <Label>Search Address</Label>
              <div className="relative mt-1">
                <div className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">
                  {isSearching ? (
                    <Loader2 className="h-4 w-4 animate-spin text-primary" />
                  ) : (
                    <Search className="h-4 w-4" />
                  )}
                </div>
                <Input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onFocus={() => searchQuery.length >= 3 && setShowSuggestions(true)}
                  placeholder="Start typing your address to search and auto-fill..."
                  className="pl-9 pr-4"
                />
              </div>

              {showSuggestions && suggestions.length > 0 && (
                <div className="absolute z-50 w-full mt-1 bg-white border border-zinc-200 shadow-xl max-h-60 overflow-y-auto rounded-md animate-in fade-in slide-in-from-top-2 duration-200">
                  {suggestions.map((item, index) => (
                    <button
                      key={index}
                      type="button"
                      onClick={() => handleSelectSuggestion(item)}
                      className="w-full flex items-start gap-3 p-3 text-left hover:bg-zinc-50 transition-colors border-b border-zinc-50 last:border-0"
                    >
                      <MapPin size={16} className="text-gray-400 mt-0.5 shrink-0" />
                      <div>
                        <p className="text-sm font-semibold text-gray-900 line-clamp-1">
                          {item.display_name.split(',')[0]}
                        </p>
                        <p className="text-xs text-gray-500 line-clamp-1">
                          {item.display_name.split(',').slice(1).join(',')}
                        </p>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <Field
              label={addressRequired ? 'Address line 1 *' : 'Address line 1'}
              value={value.address}
              error={errors?.address}
              placeholder="1 Test Street"
              onChange={(v) => setValue('address', v)}
            />
            <Field
              label="Address line 2"
              value={value.address_line2}
              error={errors?.address_line2}
              placeholder="Apartment, suite, area"
              onChange={(v) => setValue('address_line2', v)}
            />
            <Field
              label={addressRequired ? 'City *' : 'City'}
              value={value.city}
              error={errors?.city}
              placeholder="London"
              onChange={(v) => setValue('city', v)}
            />
            <Field
              label={addressRequired ? 'Postcode *' : 'Postcode'}
              value={value.postcode}
              error={errors?.postcode}
              placeholder="SW1A 1AA"
              onChange={(v) => setValue('postcode', v)}
            />
            <Field
              label="State"
              value={value.state}
              error={errors?.state}
              placeholder="England"
              onChange={(v) => setValue('state', v)}
            />
            <Field
              label={addressRequired ? 'Country *' : 'Country'}
              value={value.country}
              error={errors?.country}
              placeholder="United Kingdom"
              onChange={(v) => setValue('country', v)}
            />
            <div className="md:col-span-2">
              <Label>Shipping details</Label>
              <Textarea
                className="mt-1 min-h-20 resize-y"
                value={value.shipping_address}
                placeholder="Full delivery address or delivery instructions"
                onChange={(event) => setValue('shipping_address', event.target.value)}
              />
              <ErrorText message={errors?.shipping_address} />
            </div>
          </div>
        </div>

        <DialogFooter className="shrink-0 gap-2 border-t px-4 pb-[calc(0.75rem+env(safe-area-inset-bottom))] pt-3 sm:px-6 sm:pb-4 sm:space-x-0">
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button type="button" onClick={onSubmit}>
            Create Customer
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
