'use client';

import { type Category } from '@repo/shared';
import { ChevronDown, PanelLeftClose, PanelLeftOpen, Search } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';

import { useCategoryTree } from '@/app/hooks/useCategory';
import { cn } from '@/lib/utils';

interface CategoryFilterSidebarProps {
  activeSlug: string;
  rootSlug?: string;
}

export default function CategoryFilterSidebar({
  activeSlug,
  rootSlug,
}: CategoryFilterSidebarProps) {
  const [query, setQuery] = useState('');
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const { data: categoryTree, isLoading } = useCategoryTree();

  const activeSlugs = useMemo(
    () => new Set([activeSlug, rootSlug].filter((slug): slug is string => Boolean(slug))),
    [activeSlug, rootSlug],
  );

  const categories = useMemo(() => {
    const activeCategories = (categoryTree ?? []).filter((category) => category.is_active);
    const normalizedQuery = query.trim().toLocaleLowerCase();

    if (!normalizedQuery) {
      return activeCategories;
    }

    return filterCategoryTree(activeCategories, normalizedQuery);
  }, [categoryTree, query]);

  return (
    <aside
      className={cn(
        'hidden shrink-0 overflow-hidden transition-[width] duration-300 ease-in-out xl:block',
        isSidebarOpen ? 'w-72 2xl:w-80' : 'w-9 2xl:w-9',
      )}
      aria-label="Filter products by category"
    >
      <div className="sticky top-20  h-[calc(100vh-7rem)] ">
        <button
          type="button"
          onClick={() => setIsSidebarOpen(true)}
          className={cn(
            'absolute left-0 top-0 z-10 flex h-9 w-9 items-center justify-center border border-zinc-200 bg-white text-zinc-500 transition-[opacity,transform,color,border-color] duration-200 hover:border-primary-300 hover:text-primary-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-400',
            isSidebarOpen
              ? 'pointer-events-none scale-75 opacity-0'
              : 'scale-100 opacity-100 delay-150',
          )}
          aria-label="Show category sidebar"
          title="Show categories"
        >
          <PanelLeftOpen size={16} />
        </button>

        <div
          className={cn(
            'absolute inset-y-0 left-0 flex w-72 flex-col border border-zinc-200 bg-white transition-[opacity,transform] duration-200 2xl:w-80',
            isSidebarOpen
              ? 'translate-x-0 opacity-100 delay-75'
              : 'pointer-events-none -translate-x-3 opacity-0',
          )}
          aria-hidden={!isSidebarOpen}
          inert={!isSidebarOpen}
        >
          <div className="border-b border-zinc-200 p-4">
            <label htmlFor="category-filter-search" className="sr-only">
              Search categories
            </label>
            <div className="flex h-10 overflow-hidden border border-zinc-300 bg-white focus-within:border-primary-400 focus-within:ring-1 focus-within:ring-primary-400">
              <input
                id="category-filter-search"
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search categories..."
                className="min-w-0 flex-1 bg-transparent px-3 text-sm text-zinc-700 outline-none placeholder:text-zinc-400"
              />
              <div
                className="flex w-10 shrink-0 items-center justify-center bg-primary-400 text-white"
                aria-hidden="true"
              >
                <Search size={17} strokeWidth={2.4} />
              </div>
            </div>
          </div>

          <div className="flex items-start justify-between gap-3 px-4 pb-3 pt-5">
            <div>
              <h2 className="text-xs font-semibold uppercase tracking-[0.13em] text-zinc-950">
                Categories
              </h2>
              <div className="mt-3 h-0.5 w-7 bg-primary-400" />
            </div>
            <button
              type="button"
              onClick={() => setIsSidebarOpen(false)}
              className="-mr-1 -mt-1 flex h-8 w-8 shrink-0 items-center justify-center text-zinc-400 transition-colors hover:bg-zinc-50 hover:text-primary-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-400"
              aria-label="Hide category sidebar"
              title="Hide categories"
            >
              <PanelLeftClose size={16} />
            </button>
          </div>

          <nav className="min-h-0 flex-1 overflow-y-auto px-4 pb-5 [scrollbar-color:transparent_transparent] [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-thumb]:bg-transparent [&::-webkit-scrollbar-track]:bg-transparent">
            {isLoading ? (
              <CategoryListSkeleton />
            ) : categories.length > 0 ? (
              <ul>
                {categories.map((category) => (
                  <CategoryTreeItem
                    key={category.id}
                    category={category}
                    activeSlugs={activeSlugs}
                    searchActive={query.trim().length > 0}
                  />
                ))}
              </ul>
            ) : (
              <p className="border-t border-zinc-100 py-5 text-sm text-zinc-500">
                No categories match “{query.trim()}”.
              </p>
            )}
          </nav>
        </div>
      </div>
    </aside>
  );
}

function CategoryTreeItem({
  category,
  activeSlugs,
  parentSlug,
  depth = 0,
  searchActive,
}: {
  category: Category;
  activeSlugs: Set<string>;
  parentSlug?: string;
  depth?: number;
  searchActive: boolean;
}) {
  const children = (category.children ?? []).filter((child) => child.is_active);
  const isActive = activeSlugs.has(category.slug);
  const containsActiveCategory = hasActiveCategory(category, activeSlugs);
  const hasChildren = children.length > 0;
  const [isExpanded, setIsExpanded] = useState(isActive || containsActiveCategory);
  const showChildren = hasChildren && (searchActive || isExpanded);
  const href = parentSlug
    ? `/product-category/${parentSlug}/${category.slug}`
    : `/product-category/${category.slug}`;

  useEffect(() => {
    if (isActive || containsActiveCategory) {
      setIsExpanded(true);
    }
  }, [containsActiveCategory, isActive]);

  return (
    <li>
      <div
        className={cn(
          'group flex min-h-11 items-stretch border-b border-zinc-100 text-sm transition-colors',
          isActive
            ? 'font-semibold text-primary-500'
            : containsActiveCategory
              ? 'font-medium text-zinc-900'
              : 'text-zinc-600',
        )}
        style={{ paddingLeft: `${Math.min(depth, 3) * 14}px` }}
      >
        <Link
          href={href}
          aria-current={isActive ? 'page' : undefined}
          className="flex min-w-0 flex-1 items-center justify-between gap-3 py-2 pl-0 pr-2 transition-colors hover:text-primary-500"
        >
          <span className="min-w-0 leading-5">{category.name}</span>
          <span
            className={cn(
              'shrink-0 text-[10px] tabular-nums',
              isActive ? 'text-primary-400' : 'text-zinc-400 group-hover:text-primary-400',
            )}
          >
            ({(category._count?.products ?? 0).toLocaleString('en-GB')})
          </span>
        </Link>

        {hasChildren && (
          <button
            type="button"
            onClick={() => setIsExpanded((current) => !current)}
            className="flex w-9 shrink-0 items-center justify-center text-zinc-400 transition-colors hover:bg-primary-50 hover:text-primary-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary-400"
            aria-expanded={showChildren}
            aria-label={`${showChildren ? 'Collapse' : 'Expand'} ${category.name}`}
          >
            <ChevronDown
              size={15}
              className={cn('transition-transform duration-200', !showChildren && '-rotate-90')}
            />
          </button>
        )}
      </div>

      {showChildren && (
        <ul className="ml-0 border-l border-zinc-200">
          {children.map((child) => (
            <CategoryTreeItem
              key={child.id}
              category={child}
              activeSlugs={activeSlugs}
              parentSlug={category.slug}
              depth={depth + 1}
              searchActive={searchActive}
            />
          ))}
        </ul>
      )}
    </li>
  );
}

function hasActiveCategory(category: Category, activeSlugs: Set<string>): boolean {
  return (category.children ?? []).some(
    (child) => activeSlugs.has(child.slug) || hasActiveCategory(child, activeSlugs),
  );
}

function filterCategoryTree(categories: Category[], query: string): Category[] {
  return categories.flatMap((category) => {
    const activeChildren = (category.children ?? []).filter((child) => child.is_active);
    const filteredChildren = filterCategoryTree(activeChildren, query);
    const matches = category.name.toLocaleLowerCase().includes(query);

    if (!matches && filteredChildren.length === 0) {
      return [];
    }

    return [
      {
        ...category,
        children: matches ? activeChildren : filteredChildren,
      },
    ];
  });
}

function CategoryListSkeleton() {
  return (
    <div className="space-y-1 py-1" aria-hidden="true">
      {Array.from({ length: 9 }).map((_, index) => (
        <div key={index} className="h-10 animate-pulse border-b border-zinc-100 py-3">
          <div
            className="h-3 rounded-full bg-zinc-100"
            style={{ width: `${60 + (index % 3) * 12}%` }}
          />
        </div>
      ))}
    </div>
  );
}
