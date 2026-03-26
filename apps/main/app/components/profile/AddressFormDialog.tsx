import React, { useEffect, useState, useRef } from 'react';
import { useForm, UseFormRegister } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Check, Search, MapPin, Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@repo/ui/dialog';
import { useClickOutside, useDebounce, useToast } from '@repo/shared';
import { addressSchema, AddressFormData } from '../../schema/address.schema';
import { Address, addressApi, AddressSearchResult } from '../../api/address.api';

interface AddressFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (data: AddressFormData) => Promise<void>;
  initialData?: Address | null;
  title: string;
}

const InputField = ({
  label,
  required,
  type = 'text',
  placeholder,
  name,
  register,
  error,
}: {
  label: string;
  required?: boolean;
  type?: string;
  placeholder?: string;
  name: keyof AddressFormData;
  register: UseFormRegister<AddressFormData>;
  error?: string;
}) => (
  <div className="space-y-1.5 group/input">
    <label className="text-xs font-semibold text-gray-500 uppercase tracking-widest flex items-center gap-1 group-focus-within/input:text-primary-400 transition-all duration-200">
      {label}
      {required && <span className="text-primary-400 font-bold">*</span>}
    </label>
    <input
      type={type}
      {...register(name)}
      placeholder={placeholder}
      className={cn(
        'w-full bg-white border p-2.5  focus:outline-none transition-all duration-200 rounded-xs text-sm font-medium placeholder:text-zinc-300',
        error
          ? 'border-red-500 focus:border-red-500 focus:ring-1 focus:ring-red-500'
          : 'border-zinc-200 focus:border-primary-200 focus:ring-1 focus:ring-primary-200',
      )}
    />
    {error && (
      <p className="text-xs text-red-500 font-bold uppercase tracking-tight mt-1">{error}</p>
    )}
  </div>
);

export function AddressFormDialog({
  open,
  onOpenChange,
  onSubmit,
  initialData,
  title,
}: AddressFormDialogProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [suggestions, setSuggestions] = useState<AddressSearchResult[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const searchRef = useRef<HTMLDivElement>(null);

  const debouncedSearchQuery = useDebounce(searchQuery, 500);
  const { success } = useToast();

  useClickOutside(searchRef, () => {
    setShowSuggestions(false);
  });

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<AddressFormData>({
    resolver: zodResolver(addressSchema),
    defaultValues: {
      first_name: '',
      last_name: '',
      receiver_name: '',
      phone: '',
      address_line1: '',
      address_line2: '',
      city: '',
      state: '',
      postal_code: '',
      country: 'GB',
      note: '',
      is_default: false,
    } as AddressFormData,
  });

  useEffect(() => {
    if (open && initialData) {
      reset({
        first_name: initialData.first_name,
        last_name: initialData.last_name,
        receiver_name: initialData.receiver_name || '',
        phone: initialData.phone,
        address_line1: initialData.address_line1,
        address_line2: initialData.address_line2 || '',
        city: initialData.city,
        state: initialData.state || '',
        postal_code: initialData.postal_code,
        country: initialData.country,
        note: initialData.note || '',
        is_default: initialData.is_default,
      });
    } else if (open && !initialData) {
      reset({
        first_name: '',
        last_name: '',
        receiver_name: '',
        phone: '',
        address_line1: '',
        address_line2: '',
        city: '',
        state: '',
        postal_code: '',
        country: 'GB',
        note: '',
        is_default: false,
      });
    }
  }, [open, initialData, reset]);

  // Debounced search
  useEffect(() => {
    if (debouncedSearchQuery.length < 1) {
      setSuggestions([]);
      return;
    }

    const search = async () => {
      setIsSearching(true);
      try {
        const response = await addressApi.searchAddress(debouncedSearchQuery);
        setSuggestions(response.data || []);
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
    setValue('address_line1', suggestion.address_line1);
    setValue('city', suggestion.city);
    setValue('state', suggestion.state);
    setValue('postal_code', suggestion.postal_code);
    if (suggestion.country) {
      // Note: Photon returns 2-char code in properties.countrycode,
      // but my mapped version already has it as properties.countrycode || 'GB'
      // Handle mapping to the UI's select options
      setValue('country', suggestion.country.toUpperCase());
    }
    setShowSuggestions(false);
    setSearchQuery(suggestion.display_name);
  };

  const onFormSubmit = async (data: AddressFormData) => {
    try {
      await onSubmit(data);
      onOpenChange(false);
      reset();
      setSearchQuery('');
      success('Address saved successfully');
    } catch (error) {
      console.error('Failed to save address:', error);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-5xl p-0 border-none bg-white rounded-none overflow-hidden">
        <DialogHeader className="p-6 border-b border-zinc-100 flex flex-row items-center justify-between">
          <DialogTitle className="text-base font-semibold uppercase  text-primary-400 m-0">
            {title}
          </DialogTitle>
        </DialogHeader>

        <form
          onSubmit={handleSubmit(onFormSubmit)}
          className="p-6 space-y-6 max-h-[80vh] overflow-y-auto"
        >
          {/* Global Address Search */}
          <div className="space-y-1.5 relative" ref={searchRef}>
            <label className="text-xs font-semibold text-gray-500 uppercase tracking-widest flex items-center gap-1">
              Search Your Address
            </label>
            <div className="relative">
              <div className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">
                {isSearching ? (
                  <Loader2 size={16} className="animate-spin text-primary-400" />
                ) : (
                  <Search size={16} />
                )}
              </div>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onFocus={() => searchQuery.length >= 3 && setShowSuggestions(true)}
                placeholder="Start typing your address..."
                className="w-full  border border-zinc-200 pl-10 pr-4 py-2 focus:outline-none focus:border-primary-400 focus:ring-1 focus:ring-primary-400/10 transition-all text-sm font-medium placeholder:text-zinc-400 rounded-xs"
              />
            </div>

            {/* Suggestions Dropdown */}
            {showSuggestions && suggestions.length > 0 && (
              <div className="absolute z-50 w-full mt-1 bg-white border border-zinc-200 shadow-xl max-h-60 overflow-y-auto rounded-xs animate-in fade-in slide-in-from-top-2 duration-200">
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
            <p className="text-[10px] text-zinc-400 italic">
              Powered by OpenStreetMap. Select a result to auto-fill the form below.
            </p>
          </div>

          <div className="border-t border-zinc-100 pt-6">
            <div className="grid grid-cols-2 gap-4">
              <InputField
                placeholder="John"
                label="First Name"
                required
                name="first_name"
                register={register}
                error={errors.first_name?.message}
              />
              <InputField
                placeholder="Doe"
                label="Last Name"
                required
                name="last_name"
                register={register}
                error={errors.last_name?.message}
              />
            </div>
          </div>

          <InputField
            label="Receiver Name (Optional)"
            placeholder="e.g. John Doe"
            name="receiver_name"
            register={register}
            error={errors.receiver_name?.message}
          />

          <InputField
            label="Phone"
            placeholder="0123456789"
            required
            type="tel"
            name="phone"
            register={register}
            error={errors.phone?.message}
          />

          <div className="space-y-4 pt-2">
            <InputField
              label="Street Address"
              required
              name="address_line1"
              register={register}
              error={errors.address_line1?.message}
              placeholder="House number and street name"
            />
            <InputField
              label="Apartment, suite, etc. (Optional)"
              name="address_line2"
              register={register}
              error={errors.address_line2?.message}
            />
          </div>

          <div className="grid grid-cols-2 gap-4 group/select">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold group-focus-within/select:text-primary-400 text-zinc-500 uppercase tracking-widest flex items-center gap-1">
                Country <span className="text-primary-400 font-bold">*</span>
              </label>
              <select
                {...register('country')}
                className="w-full bg-white border border-zinc-200 p-2.5 rounded-none focus:outline-none focus:border-primary-400 focus:ring-1 focus:ring-primary-400/10 transition-all text-sm font-medium appearance-none"
              >
                <option value="GB">United Kingdom (UK)</option>
                <option value="US">United States (US)</option>
                <option value="VN">Vietnam</option>
              </select>
            </div>
            <InputField
              label="Town / City"
              required
              name="city"
              register={register}
              error={errors.city?.message}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <InputField
              label="County / State (Optional)"
              name="state"
              register={register}
              error={errors.state?.message}
            />
            <InputField
              label="Postcode"
              required
              name="postal_code"
              register={register}
              error={errors.postal_code?.message}
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-zinc-500 uppercase tracking-widest ">
              Note (Optional)
            </label>
            <textarea
              {...register('note')}
              rows={3}
              className="w-full bg-white border border-zinc-200 p-2.5 rounded-none focus:outline-none focus:border-primary-400 focus:ring-1 focus:ring-primary-400/10 transition-all text-sm font-medium placeholder:text-zinc-300 resize-none"
              placeholder="Notes about your delivery"
            />
          </div>

          <div className="pt-2">
            <label className="flex items-center gap-3 cursor-pointer group w-fit">
              <div className="relative w-4 h-4">
                <input type="checkbox" className="peer sr-only" {...register('is_default')} />
                <div className="w-4 h-4 border border-zinc-200 rounded-none transition-all bg-white peer-checked:bg-primary-400 peer-checked:border-primary-400" />
                <div className="absolute inset-0 scale-0 peer-checked:scale-100 transition-transform duration-200 text-white flex items-center justify-center">
                  <Check size={12} strokeWidth={4} />
                </div>
              </div>
              <span className="text-xs font-semibold text-zinc-500 uppercase tracking-widest group-hover:text-primary-400 transition-colors">
                Set as default address
              </span>
            </label>
          </div>

          <div className="pt-4 flex gap-3">
            <button
              type="button"
              onClick={() => onOpenChange(false)}
              className="flex-1 border border-zinc-200 py-4 text-xs font-semibold uppercase tracking-[0.2em] text-gray-500 hover:text-primary-400 hover:bg-primary-50 hover:cursor-pointer duration-150 hover:border-primary-400 transition-all"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="flex-1 bg-primary-400 hover:cursor-pointer text-white py-4 text-xs font-semibold uppercase tracking-[0.2em] hover:bg-primary-500 transition-all disabled:opacity-50"
            >
              {isSubmitting ? 'Saving...' : 'Save Address'}
            </button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
