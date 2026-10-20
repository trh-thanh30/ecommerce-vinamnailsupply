'use client';

import { commonApi, type UkAreaSuggestion } from '@/app/features/common/api/common.api';
import {
  useCodPostcodes,
  useCreateCodPostcode,
  useDeleteCodPostcode,
  useUpdateCodPostcode,
} from '@/app/features/shipping-fees/hooks/use-shipping-fees';
import { useDebounce, useToast } from '@repo/shared';
import { Button } from '@repo/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@repo/ui/card';
import { ConfirmDialog } from '@repo/ui/confirm-dialog';
import { Input } from '@repo/ui/input';
import { cn } from '@repo/ui/lib/utils';
import {
  Banknote,
  CircleOff,
  Loader2,
  MapPin,
  Power,
  PowerOff,
  Search,
  Trash2,
} from 'lucide-react';
import { FormEvent, useEffect, useMemo, useRef, useState } from 'react';

const MANUAL_PATTERN = /^[A-Z]{1,2}(?:\d[A-Z\d]?)?$/;

function normalizePattern(value: string) {
  return value.replace(/\s+/g, '').trim().toUpperCase();
}

function getSuggestionParts(postcode: string) {
  const normalized = normalizePattern(postcode);
  if (normalized.length < 5) return null;
  const outwardCode = normalized.slice(0, -3);
  const area = outwardCode.match(/^[A-Z]{1,2}/)?.[0];
  if (!area || !MANUAL_PATTERN.test(outwardCode)) return null;
  return { area, outwardCode };
}

export function CodPostcodePanel() {
  const toast = useToast();
  const { data: postcodes = [], isLoading } = useCodPostcodes();
  const createPostcode = useCreateCodPostcode();
  const updatePostcode = useUpdateCodPostcode();
  const deletePostcode = useDeleteCodPostcode();
  const [query, setQuery] = useState('');
  const [suggestions, setSuggestions] = useState<UkAreaSuggestion[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const searchRef = useRef<HTMLDivElement>(null);
  const debouncedQuery = useDebounce(query, 500);
  const normalizedQuery = normalizePattern(query);
  const canAddManually = MANUAL_PATTERN.test(normalizedQuery);

  useEffect(() => {
    if (debouncedQuery.trim().length < 2) {
      setSuggestions([]);
      return;
    }

    let active = true;
    setIsSearching(true);
    commonApi
      .getUkAreas(debouncedQuery)
      .then((results) => {
        if (!active) return;
        const unique = results.filter(
          (item, index, list) =>
            item.postcode &&
            list.findIndex((candidate) => candidate.postcode === item.postcode) === index,
        );
        setSuggestions(unique);
        setShowSuggestions(true);
      })
      .catch(() => {
        if (active) setSuggestions([]);
      })
      .finally(() => {
        if (active) setIsSearching(false);
      });

    return () => {
      active = false;
    };
  }, [debouncedQuery]);

  useEffect(() => {
    const close = (event: MouseEvent) => {
      if (!searchRef.current?.contains(event.target as Node)) setShowSuggestions(false);
    };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, []);

  const existingPatterns = useMemo(
    () => new Set(postcodes.map((item) => item.postcode_pattern)),
    [postcodes],
  );

  const addPattern = (pattern: string, displayName?: string) => {
    const normalized = normalizePattern(pattern);
    if (!MANUAL_PATTERN.test(normalized)) {
      toast.error('Use a UK postcode area or outward code, for example L or L15.');
      return;
    }
    if (existingPatterns.has(normalized)) {
      toast.error(`${normalized} is already in the COD postcode list.`);
      return;
    }

    createPostcode.mutate(
      {
        postcode_pattern: normalized,
        display_name: displayName?.trim() || null,
        is_active: true,
      },
      {
        onSuccess: () => {
          toast.success(`${normalized} added to COD delivery.`);
          setQuery('');
          setSuggestions([]);
          setShowSuggestions(false);
        },
        onError: (error) =>
          toast.error(error instanceof Error ? error.message : 'Could not add postcode.'),
      },
    );
  };

  const submitManualPattern = (event: FormEvent) => {
    event.preventDefault();
    addPattern(normalizedQuery);
  };

  return (
    <div className="min-w-0">
      <Card className="min-w-0 overflow-hidden border-border/70 shadow-none">
        <CardHeader className="border-b p-3 md:p-4">
          <div className="flex items-start gap-3">
            <div className="mt-0.5 shrink-0 text-muted-foreground">
              <Banknote className="h-4 w-4" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <CardTitle className="text-base leading-6">Cash on Delivery postcodes</CardTitle>
              <CardDescription className="mt-1 text-xs leading-5">
                COD appears at checkout only when the delivery postcode matches an active entry.
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4 p-3 sm:p-4">
          <form onSubmit={submitManualPattern} className="space-y-2">
            <label className="text-xs text-muted-foreground">Add postcode coverage</label>
            <div className="flex items-start gap-2">
              <div ref={searchRef} className="relative min-w-0 grow">
                {isSearching ? (
                  <Loader2 className="absolute left-3 top-3 h-4 w-4 animate-spin text-muted-foreground" />
                ) : (
                  <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                )}
                <Input
                  value={query}
                  onChange={(event) => {
                    setQuery(event.target.value);
                    setShowSuggestions(true);
                  }}
                  onFocus={() => setShowSuggestions(true)}
                  placeholder="Search Liverpool, L15, or type a postcode area"
                  className="pl-9"
                />

                {showSuggestions && suggestions.length > 0 && (
                  <div className="absolute z-50 mt-1 max-h-72 w-full overflow-y-auto rounded-md border bg-background p-1 shadow-xl">
                    {suggestions.map((suggestion) => {
                      const parts = getSuggestionParts(suggestion.postcode);
                      if (!parts) return null;
                      const location = [suggestion.admin_district, suggestion.region]
                        .filter(Boolean)
                        .join(', ');
                      return (
                        <div
                          key={`${suggestion.postcode}-${location}`}
                          className="border-b p-3 last:border-b-0"
                        >
                          <div className="flex items-start gap-2">
                            <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
                            <div className="min-w-0 grow">
                              <p className="text-sm font-semibold">{suggestion.postcode}</p>
                              <p className="truncate text-xs text-muted-foreground">{location}</p>
                            </div>
                          </div>
                          <div className="mt-3 flex flex-wrap gap-2 pl-6">
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              disabled={existingPatterns.has(parts.area)}
                              onClick={() => addPattern(parts.area, `${location} postcode area`)}
                            >
                              Area {parts.area}
                            </Button>
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              disabled={existingPatterns.has(parts.outwardCode)}
                              onClick={() => addPattern(parts.outwardCode, location)}
                            >
                              District {parts.outwardCode}
                            </Button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
              <Button
                type="submit"
                className="h-10 shrink-0 px-5"
                disabled={!canAddManually || createPostcode.isPending}
              >
                Add
              </Button>
            </div>
            <p className="text-xs text-muted-foreground">
              Use an area such as <strong>L</strong> for broad coverage, or an outward code such as{' '}
              <strong>L15</strong> for a specific district.
            </p>
          </form>

          <div className="min-w-0 overflow-hidden rounded-xl border border-border/70">
            <div className="hidden grid-cols-[90px_minmax(0,1fr)_80px_88px] gap-3 border-b bg-muted/40 px-4 py-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground md:grid">
              <span>Pattern</span>
              <span>Location</span>
              <span>Status</span>
              <span className="text-right">Actions</span>
            </div>
            {isLoading ? (
              <div className="flex items-center justify-center gap-2 px-4 py-10 text-sm text-muted-foreground">
                <Loader2 className="h-4 w-4 animate-spin" /> Loading COD postcodes...
              </div>
            ) : postcodes.length === 0 ? (
              <div className="px-4 py-10 text-center">
                <CircleOff className="mx-auto h-6 w-6 text-muted-foreground" />
                <p className="mt-2 text-sm font-medium">COD is unavailable for every postcode</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Add an active pattern to enable it.
                </p>
              </div>
            ) : (
              postcodes.map((postcode) => (
                <div
                  key={postcode.id}
                  className="grid min-w-0 items-center gap-3 border-b px-3 py-3 last:border-b-0 md:grid-cols-[90px_minmax(0,1fr)_80px_88px] md:px-4"
                >
                  <div className="flex min-w-0 flex-col items-start gap-1 md:contents">
                    <span className="font-mono text-sm font-semibold">
                      {postcode.postcode_pattern}
                    </span>
                    <span className="min-w-0 text-xs leading-5 text-muted-foreground [overflow-wrap:anywhere]">
                      {postcode.display_name || 'Manually added'}
                    </span>
                    <span
                      className={
                        postcode.is_active
                          ? 'hidden text-xs text-emerald-700 md:inline'
                          : 'hidden text-xs text-muted-foreground md:inline'
                      }
                    >
                      {postcode.is_active ? 'Active' : 'Inactive'}
                    </span>
                  </div>
                  <div className="-mx-3 flex items-center justify-end gap-1 border-t border-border/70 px-3 pt-2 md:mx-0 md:border-0 md:p-0">
                    <span className="mr-auto inline-flex items-center gap-1.5 text-xs text-muted-foreground md:hidden">
                      <span
                        aria-hidden="true"
                        className={cn(
                          'h-1.5 w-1.5 shrink-0 rounded-full',
                          postcode.is_active ? 'bg-emerald-500' : 'bg-amber-500',
                        )}
                      />
                      {postcode.is_active ? 'Active' : 'Inactive'}
                    </span>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      title={postcode.is_active ? 'Set inactive' : 'Set active'}
                      aria-label={`${postcode.is_active ? 'Set inactive' : 'Set active'} ${postcode.postcode_pattern}`}
                      className="h-10 w-10 shrink-0"
                      disabled={updatePostcode.isPending}
                      onClick={() =>
                        updatePostcode.mutate(
                          { id: postcode.id, payload: { is_active: !postcode.is_active } },
                          {
                            onSuccess: () => toast.success(`${postcode.postcode_pattern} updated.`),
                            onError: (error) =>
                              toast.error(
                                error instanceof Error ? error.message : 'Update failed.',
                              ),
                          },
                        )
                      }
                    >
                      {postcode.is_active ? (
                        <PowerOff className="h-4 w-4" />
                      ) : (
                        <Power className="h-4 w-4" />
                      )}
                    </Button>
                    <ConfirmDialog
                      title={`Delete ${postcode.postcode_pattern}?`}
                      description="Customers in this postcode coverage will no longer see Cash on Delivery unless another active pattern matches."
                      confirmText="Delete postcode"
                      onConfirm={() =>
                        deletePostcode.mutateAsync(postcode.id, {
                          onSuccess: () => toast.success(`${postcode.postcode_pattern} deleted.`),
                          onError: (error) =>
                            toast.error(error instanceof Error ? error.message : 'Delete failed.'),
                        })
                      }
                      trigger={
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          disabled={deletePostcode.isPending}
                          aria-label={`Delete ${postcode.postcode_pattern}`}
                          className="h-10 w-10 shrink-0 hover:bg-destructive/10"
                        >
                          <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                      }
                    />
                  </div>
                </div>
              ))
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
