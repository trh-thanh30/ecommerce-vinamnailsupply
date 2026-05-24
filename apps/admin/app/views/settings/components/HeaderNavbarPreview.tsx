'use client';

import { type CategoryTree } from '@/app/features/categories/api/category.api';
import { Button } from '@repo/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@repo/ui/dialog';
import { ChevronDown, ChevronRight, Eye, Menu, X } from 'lucide-react';
import { useState } from 'react';

interface HeaderNavbarPreviewProps {
  categories: CategoryTree[];
  selectedCategoryIds: string[];
  isLoading: boolean;
}

export function HeaderNavbarPreview({
  categories,
  selectedCategoryIds,
  isLoading,
}: HeaderNavbarPreviewProps) {
  const [activeCategory, setActiveCategory] = useState<CategoryTree | null>(null);
  const [previewMode, setPreviewMode] = useState<'desktop' | 'mobile'>('desktop');
  const [expandedMobileCategories, setExpandedMobileCategories] = useState<Record<string, boolean>>(
    {},
  );
  const hasCustomHeaderCategories = selectedCategoryIds.length > 0;
  const navigationCategories = hasCustomHeaderCategories
    ? getSelectedNavigationCategories(categories, selectedCategoryIds)
    : categories;

  const categoryLinks = navigationCategories
    .filter(
      (category) =>
        category.is_active &&
        !category.is_deleted &&
        category.name.toLowerCase() !== 'uncategorized' &&
        category.name.toLowerCase() !== 'see all categories',
    )
    .map((category) => ({
      label: category.name,
      hasMega: (category.children?.length || 0) > 0,
      category,
    }));

  const visibleCategoryLinks = hasCustomHeaderCategories
    ? categoryLinks
    : categoryLinks.slice(0, 7);
  const visibleMobileCategories = navigationCategories.filter(
    (category) =>
      category.is_active &&
      !category.is_deleted &&
      category.name.toLowerCase() !== 'uncategorized' &&
      category.name.toLowerCase() !== 'see all categories',
  );
  const previewLinks = [
    { label: 'NEW IN', hasMega: false, category: null },
    ...visibleCategoryLinks,
    { label: 'BRANDS', hasMega: true, category: null },
    { label: 'SALE', hasMega: false, category: null },
  ];

  return (
    <Dialog
      onOpenChange={() => {
        setActiveCategory(null);
        setExpandedMobileCategories({});
      }}
    >
      <DialogTrigger asChild>
        <Button type="button" variant="outline" size="sm" className="mt-2 w-full sm:w-auto">
          <Eye className="mr-2 h-4 w-4" />
          Preview client navbar
        </Button>
      </DialogTrigger>
      <DialogContent className="flex flex-col gap-0 overflow-hidden p-0 h-[100dvh] w-screen max-w-none rounded-none border-0 sm:h-[92vh] sm:max-h-[92vh] sm:w-[calc(100vw-2rem)] sm:max-w-7xl sm:rounded-lg sm:border">
        <DialogHeader className="shrink-0 border-b py-4">
          <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between w-full">
            <div className="pl-6 pr-16 space-y-1 mb-4 sm:mb-0 text-left sm:pr-20">
              <DialogTitle>Client navbar preview</DialogTitle>
              <DialogDescription>
                {hasCustomHeaderCategories
                  ? `${visibleCategoryLinks.length} selected category link${visibleCategoryLinks.length === 1 ? '' : 's'}`
                  : 'Default mode: first 7 active categories'}
              </DialogDescription>
            </div>

            {/* Edge-to-edge divider on mobile without negative margin */}
            <div className="border-t w-full mb-4 sm:hidden" />

            <div className="flex w-full sm:w-auto justify-end px-6 sm:pl-0 sm:pr-12 lg:pr-16">
              <div className="flex w-fit rounded-md border bg-muted/30 p-1">
                <Button
                  type="button"
                  size="sm"
                  variant={previewMode === 'desktop' ? 'default' : 'ghost'}
                  className="h-8"
                  onClick={() => {
                    setPreviewMode('desktop');
                    setActiveCategory(null);
                  }}
                >
                  Desktop
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant={previewMode === 'mobile' ? 'default' : 'ghost'}
                  className="h-8"
                  onClick={() => {
                    setPreviewMode('mobile');
                    setActiveCategory(null);
                  }}
                >
                  Mobile
                </Button>
              </div>
            </div>
          </div>
        </DialogHeader>

        <div className="min-h-0 flex-1 overflow-auto px-6 pb-6 pt-5">
          {previewMode === 'desktop' ? (
            <DesktopNavbarPreview
              isLoading={isLoading}
              previewLinks={previewLinks}
              activeCategory={activeCategory}
              onActiveCategoryChange={setActiveCategory}
            />
          ) : (
            <MobileNavbarPreview
              categories={visibleMobileCategories}
              expandedCategories={expandedMobileCategories}
              isLoading={isLoading}
              onToggleCategory={(categoryId) =>
                setExpandedMobileCategories((current) => ({
                  ...current,
                  [categoryId]: !current[categoryId],
                }))
              }
            />
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

function DesktopNavbarPreview({
  isLoading,
  previewLinks,
  activeCategory,
  onActiveCategoryChange,
}: {
  isLoading: boolean;
  previewLinks: Array<{
    label: string;
    hasMega: boolean;
    category: CategoryTree | null;
  }>;
  activeCategory: CategoryTree | null;
  onActiveCategoryChange: (category: CategoryTree | null) => void;
}) {
  return (
    <div className="min-h-[680px] min-w-[1024px] rounded-md border bg-white shadow-sm">
      <div className="mx-auto flex h-20 w-full max-w-7xl items-center justify-between gap-8 border-b border-[#f2ede8] px-4 sm:px-6 lg:px-8">
        <div className="shrink-0 text-lg font-semibold tracking-wide text-primary-500">
          Storefront
        </div>
        <div className="h-9 min-w-32 flex-1 max-w-md rounded-full border bg-zinc-50" />
        <div className="flex shrink-0 gap-3 text-xs font-semibold uppercase tracking-widest text-zinc-500">
          Account
          <span>Cart</span>
        </div>
      </div>

      <div className="relative min-h-[560px]" onMouseLeave={() => onActiveCategoryChange(null)}>
        <div className="border-b bg-white">
          {isLoading ? (
            <div className="mx-auto flex w-full max-w-7xl gap-6 px-4 py-2.5 sm:px-6 lg:px-8">
              {[1, 2, 3, 4, 5].map((item) => (
                <div key={item} className="h-4 w-24 rounded-full bg-muted" />
              ))}
            </div>
          ) : previewLinks.length > 0 ? (
            <div className="custom-scrollbar mx-auto flex w-full max-w-7xl items-center justify-center gap-6 overflow-x-auto overflow-y-hidden px-4 py-2.5 sm:px-6 lg:gap-10 lg:px-8">
              {previewLinks.map((link) => (
                <button
                  key={link.label}
                  type="button"
                  className="group relative flex shrink-0 items-center gap-1.5 py-2 text-sm font-semibold uppercase tracking-widest text-gray-900/70 transition-colors hover:text-primary-400"
                  onMouseEnter={() =>
                    onActiveCategoryChange(link.category && link.hasMega ? link.category : null)
                  }
                >
                  <span>{link.label}</span>
                  {link.hasMega && (
                    <ChevronDown className="h-3.5 w-3.5 text-gray-900/40 transition-transform group-hover:rotate-180 group-hover:text-primary-400" />
                  )}
                  <span className="absolute bottom-0 left-1/2 h-0.5 w-0 -translate-x-1/2 bg-primary-500 transition-all group-hover:w-full" />
                </button>
              ))}
            </div>
          ) : (
            <p className="px-2 py-4 text-sm text-muted-foreground">
              No active categories match the current selection.
            </p>
          )}
        </div>

        <PreviewMegaMenu parentCategory={activeCategory} />
      </div>
    </div>
  );
}

function MobileNavbarPreview({
  categories,
  expandedCategories,
  onToggleCategory,
  isLoading,
}: {
  categories: CategoryTree[];
  expandedCategories: Record<string, boolean>;
  onToggleCategory: (categoryId: string) => void;
  isLoading: boolean;
}) {
  return (
    <div className="mx-auto flex min-h-[720px] w-full max-w-[430px] flex-col overflow-hidden rounded-[24px] border bg-white shadow-xl">
      <div className="flex h-16 items-center justify-between border-b border-primary-100/50 bg-linear-to-r from-primary-50/60 to-white px-5">
        <button
          type="button"
          className="flex h-10 w-10 items-center justify-center rounded-full text-gray-600"
        >
          <Menu size={22} />
        </button>
        <div className="text-center">
          <span className="block text-base font-semibold uppercase tracking-[0.15em] text-primary-500">
            Moonshine
          </span>
          <span className="block text-[10px] font-medium uppercase tracking-[0.25em] text-zinc-400">
            Nail &amp; Beauty
          </span>
        </div>
        <button
          type="button"
          className="flex h-9 w-9 items-center justify-center rounded-full border border-primary-200 text-primary-400"
        >
          <X size={16} strokeWidth={2.5} />
        </button>
      </div>

      <div className="border-b border-gray-100 p-4">
        <div className="h-10 rounded-full bg-gray-50" />
      </div>

      <nav className="flex-1 overflow-y-auto pb-10">
        <div className="border-b border-gray-100 bg-zinc-50/50 px-6 py-5">
          <p className="text-xs font-semibold uppercase tracking-widest text-zinc-400">Menu</p>
        </div>
        <ul>
          <li className="border-b border-gray-50 px-6 py-4 text-xs font-medium uppercase tracking-wide text-zinc-800">
            New In
          </li>
          {isLoading ? (
            <li className="space-y-3 px-6 py-5">
              {[1, 2, 3, 4].map((item) => (
                <div key={item} className="h-4 rounded-full bg-muted" />
              ))}
            </li>
          ) : (
            categories.map((category) => (
              <MobileCategoryItem
                key={category.id}
                category={category}
                expandedCategories={expandedCategories}
                onToggleCategory={onToggleCategory}
              />
            ))
          )}
          <li className="border-b border-gray-50 px-6 py-4 text-xs font-medium uppercase tracking-wide text-zinc-800">
            Brands
          </li>
          <li className="border-b border-gray-50 px-6 py-4 text-xs font-medium uppercase tracking-wide text-zinc-800">
            Sale
          </li>
        </ul>
      </nav>
    </div>
  );
}

function MobileCategoryItem({
  category,
  expandedCategories,
  onToggleCategory,
  depth = 0,
}: {
  category: CategoryTree;
  expandedCategories: Record<string, boolean>;
  onToggleCategory: (categoryId: string) => void;
  depth?: number;
}) {
  const hasChildren = category.children && category.children.length > 0;
  const isExpanded = expandedCategories[category.id];
  const paddingClass = depth === 0 ? 'px-6' : depth === 1 ? 'pl-10 pr-6' : 'pl-14 pr-6';

  return (
    <li className="w-full">
      <div className="flex items-center justify-between border-b border-gray-50">
        <div
          className={`min-w-0 flex-1 py-4 text-xs font-medium uppercase tracking-wide text-zinc-800 ${paddingClass}`}
        >
          <span className="block truncate">{category.name}</span>
        </div>
        {hasChildren && (
          <button
            type="button"
            onClick={() => onToggleCategory(category.id)}
            className="p-4 text-gray-400 transition-colors hover:text-gray-900"
          >
            <ChevronDown
              size={18}
              className={`transition-transform duration-200 ${isExpanded ? 'rotate-180' : ''}`}
            />
          </button>
        )}
      </div>
      {hasChildren && isExpanded && (
        <ul className="bg-zinc-50/50">
          {category.children!.map((child) => (
            <MobileCategoryItem
              key={child.id}
              category={child}
              expandedCategories={expandedCategories}
              onToggleCategory={onToggleCategory}
              depth={depth + 1}
            />
          ))}
        </ul>
      )}
    </li>
  );
}

function PreviewMegaMenu({ parentCategory }: { parentCategory: CategoryTree | null }) {
  if (!parentCategory || !parentCategory.children?.length) return null;

  const subCategories = parentCategory.children;

  return (
    <div
      className={`absolute left-1/2 top-[57px] z-50 w-full max-w-7xl -translate-x-1/2 overflow-hidden rounded-b-xl border border-t-0 border-gray-100 bg-white shadow-2xl ${subCategories.length > 10 ? 'max-h-[58vh] overflow-y-auto' : 'h-fit'}`}
    >
      <div className="mx-auto grid grid-cols-1 gap-x-10 gap-y-2 px-8 py-10 md:grid-cols-4 lg:grid-cols-5">
        {subCategories.map((subCategory) => (
          <PreviewCategoryGroup key={subCategory.id} category={subCategory} />
        ))}
      </div>

      <div className="flex items-center justify-between border-t border-zinc-100 bg-zinc-50/50 px-8 py-4">
        <p className="text-[13px] italic text-zinc-500">
          Explore our complete {parentCategory.name} collection
        </p>
        <div className="flex items-center gap-1 text-[13px] font-bold text-primary-500">
          View All {parentCategory.name}
          <ChevronRight size={14} />
        </div>
      </div>
    </div>
  );
}

function PreviewCategoryGroup({ category }: { category: CategoryTree }) {
  const children = category.children || [];

  return (
    <div className="mb-8">
      <div className="mb-3 flex items-center text-[15px] font-semibold uppercase tracking-wider text-zinc-900">
        {category.name}
      </div>
      <ul className="space-y-2">
        {children.slice(0, 8).map((child) => (
          <li key={child.id}>
            <div className="group flex items-center text-[13px] text-zinc-500 transition-colors hover:text-primary-500">
              <ChevronRight
                size={12}
                className="mr-1.5 text-gray-900/20 transition-colors group-hover:text-primary-500"
              />
              <span>{child.name}</span>
            </div>
          </li>
        ))}
        <li className="pt-1">
          <div className="text-[12px] font-semibold text-zinc-400 transition-colors hover:text-zinc-900 hover:underline">
            View all {category.name}
          </div>
        </li>
      </ul>
    </div>
  );
}

function getSelectedNavigationCategories(categories: CategoryTree[], selectedIds: string[]) {
  const selectedIdSet = new Set(selectedIds);
  const selectedCategories: CategoryTree[] = [];

  const visit = (nodes: CategoryTree[], hasSelectedAncestor = false) => {
    for (const node of nodes) {
      const isSelected = selectedIdSet.has(node.id);
      if (isSelected && !hasSelectedAncestor) {
        selectedCategories.push(node);
      }
      visit(node.children || [], hasSelectedAncestor || isSelected);
    }
  };

  visit(categories);

  return selectedIds
    .map((id) => selectedCategories.find((category) => category.id === id))
    .filter((category): category is CategoryTree => Boolean(category));
}
