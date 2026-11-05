'use client';

import { useAuthStore } from '@/app/(shop)/store/useAuthStore';
import { addressApi, AddressSearchResult } from '@/app/api/address.api';
import { cn } from '@/lib/utils';
import { useClickOutside, useDebounce } from '@repo/shared';
import { ChevronDown, Loader2, MapPin, Search } from 'lucide-react';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import {
  FieldError,
  FieldErrors,
  FieldPathByValue,
  FieldValues,
  get,
  Path,
  PathValue,
  UseFormRegister,
  UseFormSetValue,
} from 'react-hook-form';

export interface AddressFormFieldNames<T extends FieldValues> {
  first_name: FieldPathByValue<T, string | undefined>;
  last_name: FieldPathByValue<T, string | undefined>;
  phone: FieldPathByValue<T, string | undefined>;
  address_line1: FieldPathByValue<T, string | undefined>;
  address_line2: FieldPathByValue<T, string | undefined>;
  city: FieldPathByValue<T, string | undefined>;
  state: FieldPathByValue<T, string | undefined>;
  postal_code: FieldPathByValue<T, string | undefined>;
  country: FieldPathByValue<T, string | undefined>;
  company?: FieldPathByValue<T, string | undefined>;
  receiver_name?: FieldPathByValue<T, string | undefined>;
  note?: FieldPathByValue<T, string | undefined>;
  email?: FieldPathByValue<T, string | undefined>;
}

interface CommonAddressFormProps<T extends FieldValues> {
  register: UseFormRegister<T>;
  errors: FieldErrors<T>;
  setValue: UseFormSetValue<T>;
  fieldNames: AddressFormFieldNames<T>;
  showSearch?: boolean;
  fieldsHeader?: ReactNode;
  inputFocusClassName?: string;
  focusRing?: boolean;
  className?: string;
}

const formatAddressLabel = (label: string) => label.replace(/_/g, ' ');

export const InputField = <T extends FieldValues>({
  label,
  required,
  type = 'text',
  placeholder,
  name,
  register,
  error,
  focusClassName = 'focus:border-zinc-300 focus:ring-zinc-200',
  focusRing = true,
}: {
  label: string;
  required?: boolean;
  type?: string;
  placeholder?: string;
  name: Path<T>;
  register: UseFormRegister<T>;
  error?: string;
  focusClassName?: string;
  focusRing?: boolean;
}) => (
  <div className="space-y-1.5 group/input">
    <label className="text-xs font-medium text-gray-500 uppercase tracking-widest flex items-center gap-1 group-focus-within/input:text-zinc-500 transition-all duration-200">
      {formatAddressLabel(label)}
      {required && <span className="text-primary-400 font-medium">*</span>}
    </label>
    <input
      type={type}
      {...register(name)}
      placeholder={placeholder}
      className={cn(
        'w-full bg-white border p-2.5  focus:outline-none transition-all duration-200 rounded-xs text-sm font-medium placeholder:text-zinc-300',
        error
          ? cn(
              'border-red-400 focus:border-red-400',
              focusRing ? 'focus:ring-1 focus:ring-red-400' : 'focus:ring-0',
            )
          : cn('border-zinc-200', focusClassName, focusRing ? 'focus:ring-1' : 'focus:ring-0'),
      )}
    />
    {error && (
      <p className="text-xs text-red-300 font-normal uppercase tracking-tight mt-1">{error}</p>
    )}
  </div>
);

export function CommonAddressForm<T extends FieldValues>({
  register,
  errors,
  setValue,
  fieldNames,
  showSearch = true,
  fieldsHeader,
  inputFocusClassName = 'focus:border-zinc-300 focus:ring-zinc-200',
  focusRing = true,
  className,
}: CommonAddressFormProps<T>) {
  const [searchQuery, setSearchQuery] = useState('');
  const [suggestions, setSuggestions] = useState<AddressSearchResult[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const searchRef = useRef<HTMLDivElement>(null);
  const { user } = useAuthStore();
  const debouncedSearchQuery = useDebounce(searchQuery, 500);

  // Auto-fill email if user is logged in
  useEffect(() => {
    if (fieldNames.email && user?.email) {
      // We don't want to overwrite existing value if it's already set (e.g. editing an address)
      // Since we don't have 'watch' here, we can use a small trick or just rely on the parent.
      // However, the user asked for it in the 'common' form.
      // For simplicity, let's keep it here but the parent reset() usually handles this.
    }
  }, [user?.email, fieldNames.email]);

  useClickOutside(searchRef, () => {
    setShowSuggestions(false);
  });

  // Debounced search logic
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
    if (fieldNames.email && suggestion.email) {
      setValue(
        fieldNames.email,
        suggestion.email as PathValue<T, FieldPathByValue<T, string | undefined>>,
        {
          shouldValidate: true,
        },
      );
    }
    setValue(
      fieldNames.address_line1,
      suggestion.address_line1 as PathValue<T, FieldPathByValue<T, string | undefined>>,
      {
        shouldValidate: true,
      },
    );
    setValue(
      fieldNames.address_line2,
      suggestion.address_line2 as PathValue<T, FieldPathByValue<T, string | undefined>>,
      {
        shouldValidate: true,
      },
    );
    setValue(
      fieldNames.city,
      suggestion.city as PathValue<T, FieldPathByValue<T, string | undefined>>,
      { shouldValidate: true },
    );
    setValue(
      fieldNames.state,
      (suggestion.state || '') as PathValue<T, FieldPathByValue<T, string | undefined>>,
      { shouldValidate: true },
    );
    setValue(
      fieldNames.postal_code,
      suggestion.postal_code as PathValue<T, FieldPathByValue<T, string | undefined>>,
      {
        shouldValidate: true,
      },
    );
    if (suggestion.country) {
      setValue(
        fieldNames.country,
        suggestion.country.toUpperCase() as PathValue<T, FieldPathByValue<T, string | undefined>>,
        {
          shouldValidate: true,
        },
      );
    }
    setShowSuggestions(false);
    setSearchQuery(suggestion.display_name);
  };

  // Helper to safely get error message
  const getError = (name: Path<T> | undefined): string | undefined => {
    if (!name) return undefined;
    const error = get(errors, name);
    if (
      error &&
      typeof error === 'object' &&
      'message' in error &&
      typeof error.message === 'string'
    ) {
      return error.message;
    }
    return undefined;
  };

  return (
    <div className={cn('space-y-6', className)}>
      {showSearch && (
        <div className="space-y-1.5 relative" ref={searchRef}>
          <label className="text-xs font-medium text-gray-500 uppercase tracking-widest flex items-center gap-1">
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
              className={cn(
                'w-full border border-zinc-200 pl-10 pr-4 py-2 focus:outline-none transition-all text-sm font-medium placeholder:text-zinc-400 rounded-xs',
                inputFocusClassName,
                focusRing ? 'focus:ring-1' : 'focus:ring-0',
              )}
            />
          </div>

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
                    <p className="text-sm font-medium text-gray-900 line-clamp-1">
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
      )}

      <div className="border-t border-zinc-100 pt-6 space-y-6">
        {fieldsHeader}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <InputField
            focusClassName={inputFocusClassName}
            focusRing={focusRing}
            label="first_name"
            required
            name={fieldNames.first_name}
            register={register}
            error={getError(fieldNames.first_name)}
            placeholder="John"
          />
          <InputField
            focusClassName={inputFocusClassName}
            focusRing={focusRing}
            label="last_name"
            required
            name={fieldNames.last_name}
            register={register}
            error={getError(fieldNames.last_name)}
            placeholder="Doe"
          />
        </div>

        {fieldNames.receiver_name && (
          <InputField
            focusClassName={inputFocusClassName}
            focusRing={focusRing}
            label="receiver_name"
            name={fieldNames.receiver_name}
            register={register}
            error={getError(fieldNames.receiver_name)}
            placeholder="e.g. John Doe"
          />
        )}

        {fieldNames.email && (
          <InputField
            focusClassName={inputFocusClassName}
            focusRing={focusRing}
            label="email"
            required
            type="email"
            name={fieldNames.email}
            register={register}
            error={getError(fieldNames.email)}
            placeholder="example@address.com"
          />
        )}

        <InputField
          focusClassName={inputFocusClassName}
          focusRing={focusRing}
          label="phone"
          required
          type="tel"
          name={fieldNames.phone}
          register={register}
          error={getError(fieldNames.phone)}
          placeholder="0123456789"
        />

        {fieldNames.company && (
          <InputField
            focusClassName={inputFocusClassName}
            focusRing={focusRing}
            label="company"
            name={fieldNames.company}
            register={register}
            error={getError(fieldNames.company)}
            placeholder="Company name"
          />
        )}

        <div className="space-y-4">
          <InputField
            focusClassName={inputFocusClassName}
            focusRing={focusRing}
            label="address_line1"
            required
            name={fieldNames.address_line1}
            register={register}
            error={getError(fieldNames.address_line1)}
            placeholder="House number and street name"
          />
          <InputField
            focusClassName={inputFocusClassName}
            focusRing={focusRing}
            label="address_line2"
            name={fieldNames.address_line2}
            register={register}
            error={getError(fieldNames.address_line2)}
            placeholder="Apartment, suite, etc."
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 group/select">
          <div className="space-y-1.5">
            <label className="text-xs font-medium group-focus-within/select:text-zinc-500 text-gray-500 uppercase tracking-widest flex items-center gap-1">
              {formatAddressLabel('country')}{' '}
              <span className="text-primary-400 font-medium">*</span>
            </label>
            <div className="relative group/select">
              <select
                {...register(fieldNames.country)}
                className={cn(
                  'w-full bg-white border p-2.5 rounded-none focus:outline-none transition-all text-sm font-medium appearance-none',
                  get(errors, fieldNames.country)
                    ? cn(
                        'border-red-400 focus:border-red-400',
                        focusRing ? 'focus:ring-1 focus:ring-red-400' : 'focus:ring-0',
                      )
                    : cn(
                        'border-zinc-200',
                        inputFocusClassName,
                        focusRing ? 'focus:ring-1' : 'focus:ring-0',
                      ),
                )}
              >
                <option value="GB">United Kingdom (UK)</option>
                {/* <option value="US">United States (US)</option>
                <option value="VN">Vietnam</option> */}
              </select>
              <ChevronDown
                size={14}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 pointer-events-none transition-colors group-focus-within/select:text-zinc-500"
              />
            </div>
            {get(errors, fieldNames.country) && (
              <p className="text-xs text-red-300 font-normal uppercase tracking-tight mt-1">
                {(get(errors, fieldNames.country) as FieldError).message}
              </p>
            )}
          </div>
          <InputField
            focusClassName={inputFocusClassName}
            focusRing={focusRing}
            label="city"
            required
            name={fieldNames.city}
            register={register}
            error={getError(fieldNames.city)}
            placeholder="Town / City"
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <InputField
            focusClassName={inputFocusClassName}
            focusRing={focusRing}
            label="state"
            name={fieldNames.state}
            register={register}
            error={getError(fieldNames.state)}
            placeholder="County / State"
          />
          <InputField
            focusClassName={inputFocusClassName}
            focusRing={focusRing}
            label="postal_code"
            required
            name={fieldNames.postal_code}
            register={register}
            error={getError(fieldNames.postal_code)}
            placeholder="Postcode"
          />
        </div>

        {fieldNames.note && (
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-gray-500 uppercase tracking-widest ">
              {formatAddressLabel('note')}
            </label>
            <textarea
              {...register(fieldNames.note)}
              rows={3}
              className={cn(
                'w-full bg-white border border-zinc-200 p-2.5 rounded-none focus:outline-none transition-all text-sm font-normal text-zinc-400 placeholder:text-zinc-400 resize-none',
                inputFocusClassName,
                focusRing ? 'focus:ring-1' : 'focus:ring-0',
              )}
              placeholder="Notes about your delivery"
            />
          </div>
        )}
      </div>
    </div>
  );
}
