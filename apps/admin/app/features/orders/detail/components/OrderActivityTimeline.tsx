'use client';

import { formatCurrency, formatDate } from '@repo/shared';
import { Button } from '@repo/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@repo/ui/card';
import { ChevronDown, Clock3, Eye } from 'lucide-react';
import { useState } from 'react';
import type { OrderActivity, OrderActivityItemSnapshot } from '../types';
import { activityToneClass } from '../utils';

function ProductSnapshotList({
  label,
  items,
}: {
  label: 'Before' | 'After';
  items: OrderActivityItemSnapshot[];
}) {
  return (
    <section className="min-w-0 rounded-xl border bg-background p-3">
      <div className="mb-2 flex items-center justify-between gap-2">
        <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
          {label}
        </p>
        <span className="rounded-full bg-muted px-2 py-0.5 text-[11px] font-medium">
          {items.length} {items.length === 1 ? 'line' : 'lines'}
        </span>
      </div>
      <div className="divide-y">
        {items.length ? (
          items.map((item, index) => (
            <div
              key={`${item.productId || 'unknown'}-${item.variantId || 'default'}-${index}`}
              className="grid grid-cols-[minmax(0,1fr)_auto] gap-3 py-2 first:pt-0 last:pb-0"
            >
              <div className="min-w-0">
                <p className="truncate text-xs font-semibold text-foreground">
                  {item.name || item.sku || 'Product details unavailable'}
                </p>
                <p className="mt-0.5 text-[11px] text-muted-foreground">
                  {item.sku
                    ? `SKU: ${item.sku}`
                    : item.productId
                      ? `ID: ${item.productId}`
                      : 'No SKU'}
                </p>
                {item.lineNote ? (
                  <p className="mt-1 wrap-break-word text-[11px] italic text-muted-foreground">
                    Note: {item.lineNote}
                  </p>
                ) : null}
              </div>
              <div className="text-right text-[11px]">
                <p className="font-semibold">
                  {item.quantity} × {formatCurrency(item.unitPrice)}
                </p>
                <p className="mt-0.5 text-muted-foreground">
                  {formatCurrency(item.quantity * item.unitPrice)}
                </p>
              </div>
            </div>
          ))
        ) : (
          <p className="py-2 text-xs text-muted-foreground">No product lines</p>
        )}
      </div>
    </section>
  );
}

export function OrderActivityTimeline({ activities }: { activities: OrderActivity[] }) {
  const [expandedDetailKeys, setExpandedDetailKeys] = useState<Set<string>>(
    () => new Set(activities.map((activity) => activity.key)),
  );
  const [expandedActivityKeys, setExpandedActivityKeys] = useState<Set<string>>(new Set());

  const toggleActivityDetails = (key: string) => {
    setExpandedDetailKeys((current) => {
      const next = new Set(current);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  const toggleProductChanges = (key: string) => {
    setExpandedActivityKeys((current) => {
      const next = new Set(current);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  return (
    <Card className="rounded-2xl border-none shadow-xl shadow-gray-200/50 border-b border-b-gray-200">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-xl font-semibold uppercase tracking-tight">
          <Clock3 className="h-4 w-4 text-primary" />
          Activity Timeline
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {activities.map((activity, index) => {
            const isDetailsExpanded = expandedDetailKeys.has(activity.key);

            return (
              <div key={activity.key} className="flex gap-3">
                <div className="flex flex-col items-center">
                  <span
                    className={`mt-1 flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-full ${activityToneClass(
                      activity.tone,
                    )}`}
                  >
                    <span className="h-2.5 w-2.5 rounded-full bg-current" />
                  </span>
                  {index < activities.length - 1 ? (
                    <span className="mt-1 min-h-0 w-px flex-1 bg-border" />
                  ) : null}
                </div>
                <div className="min-w-0 flex-1 pb-1">
                  <div className="flex items-start justify-between gap-2">
                    <p className="md:text-base text-sm font-semibold text-gray-900">
                      {activity.title}
                    </p>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-xs"
                      aria-label={`${isDetailsExpanded ? 'Hide' : 'Show'} ${activity.title} details`}
                      aria-expanded={isDetailsExpanded}
                      aria-controls={`activity-details-${activity.key}`}
                      onClick={() => toggleActivityDetails(activity.key)}
                      className="-mt-1 shrink-0 rounded-full text-muted-foreground"
                    >
                      <ChevronDown
                        aria-hidden="true"
                        className={`transition-transform duration-200 motion-reduce:transition-none ${isDetailsExpanded ? 'rotate-180' : ''}`}
                      />
                    </Button>
                  </div>
                  <div
                    id={`activity-details-${activity.key}`}
                    aria-hidden={!isDetailsExpanded}
                    inert={!isDetailsExpanded}
                    className={`grid transition-[grid-template-rows,opacity] duration-200 ease-in-out motion-reduce:transition-none ${isDetailsExpanded ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'}`}
                  >
                    <div className="min-h-0 overflow-hidden">
                      <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                        {activity.description}
                      </p>
                      {activity.impacts?.length ? (
                        <div className="mt-2 flex flex-wrap gap-1.5">
                          {activity.impacts.map((impact) => (
                            <span
                              key={impact.label}
                              className="rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-800"
                            >
                              {impact.label}
                            </span>
                          ))}
                        </div>
                      ) : null}
                      {activity.itemChanges ? (
                        <div className="mt-2">
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            aria-expanded={expandedActivityKeys.has(activity.key)}
                            aria-controls={`activity-products-${activity.key}`}
                            onClick={() => toggleProductChanges(activity.key)}
                            className="h-7 rounded-full px-2.5 text-xs"
                          >
                            <Eye className="h-3.5 w-3.5" />
                            {expandedActivityKeys.has(activity.key)
                              ? 'Hide product changes'
                              : 'View product changes'}
                            <ChevronDown
                              aria-hidden="true"
                              className={`h-3.5 w-3.5 transition-transform duration-200 motion-reduce:transition-none ${
                                expandedActivityKeys.has(activity.key) ? 'rotate-180' : ''
                              }`}
                            />
                          </Button>
                          <div
                            id={`activity-products-${activity.key}`}
                            aria-hidden={!expandedActivityKeys.has(activity.key)}
                            inert={!expandedActivityKeys.has(activity.key)}
                            className={`grid transition-[grid-template-rows,opacity] duration-200 ease-in-out motion-reduce:transition-none ${expandedActivityKeys.has(activity.key) ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'}`}
                          >
                            <div className="min-h-0 overflow-hidden">
                              <div className="mt-2 grid gap-2 rounded-xl bg-muted/40 p-2 md:grid-cols-2">
                                <ProductSnapshotList
                                  label="Before"
                                  items={activity.itemChanges.before}
                                />
                                <ProductSnapshotList
                                  label="After"
                                  items={activity.itemChanges.after}
                                />
                              </div>
                            </div>
                          </div>
                        </div>
                      ) : null}
                    </div>
                  </div>
                  <p className="mt-1 text-[11px] font-medium text-muted-foreground">
                    {formatDate(activity.timestamp, { showTime: true })}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}
