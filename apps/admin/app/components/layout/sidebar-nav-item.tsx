'use client';

import { cn } from '@repo/ui/lib/utils';
import { ChevronRight } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { DropdownMenu } from 'radix-ui';
import { useEffect, useId, useState } from 'react';
import {
  isSidebarMenu,
  type SidebarItem,
  type SidebarLink,
  type SidebarMenu,
} from './sidebar-navigation';

interface SidebarNavItemProps {
  item: SidebarItem;
  activeHref?: string;
  collapsed: boolean;
  onNavigate: () => void;
}

function navigationClassName(active: boolean, collapsed: boolean) {
  return cn(
    'relative flex h-9 items-center rounded-md text-sm font-medium transition-colors duration-200 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring/25 motion-reduce:transition-none',
    collapsed ? 'mx-auto w-9 justify-center' : 'w-full gap-3 px-3',
    active
      ? 'bg-slate-200 text-slate-950 dark:bg-slate-800 dark:text-slate-50'
      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-950 dark:text-slate-400 dark:hover:bg-slate-900 dark:hover:text-slate-50',
  );
}

function SidebarNavLink({
  item,
  activeHref,
  collapsed,
  onNavigate,
}: Omit<SidebarNavItemProps, 'item'> & { item: SidebarLink }) {
  const pathname = usePathname();
  const Icon = item.icon;
  const active = item.href === activeHref;

  return (
    <Link
      href={item.href}
      onNavigate={(event) => {
        if (item.href === pathname) event.preventDefault();
        onNavigate();
      }}
      aria-current={active ? 'page' : undefined}
      aria-label={collapsed ? item.label : undefined}
      title={collapsed ? item.label : undefined}
      className={navigationClassName(active, collapsed)}
    >
      <Icon aria-hidden="true" className="h-4 w-4 shrink-0" />
      {!collapsed && <span className="min-w-0 flex-1 truncate text-left">{item.label}</span>}
    </Link>
  );
}

function SidebarNavGroup({
  item,
  activeHref,
  collapsed,
  onNavigate,
}: Omit<SidebarNavItemProps, 'item'> & { item: SidebarMenu }) {
  const pathname = usePathname();
  const childActive = item.children.some((child) => child.href === activeHref);
  const [expanded, setExpanded] = useState(childActive);
  const submenuId = useId();
  const Icon = item.icon;
  const parentClassName = navigationClassName(childActive, collapsed);

  useEffect(() => {
    if (childActive) setExpanded(true);
  }, [childActive, activeHref]);

  if (collapsed) {
    return (
      <DropdownMenu.Root>
        <DropdownMenu.Trigger asChild>
          <button
            type="button"
            aria-label={item.label}
            title={item.label}
            className={parentClassName}
          >
            <Icon aria-hidden="true" className="h-4 w-4 shrink-0" />
            <span
              aria-hidden="true"
              className="absolute right-1 top-1 size-1 rounded-full bg-slate-500 dark:bg-slate-400"
            />
          </button>
        </DropdownMenu.Trigger>
        <DropdownMenu.Portal>
          <DropdownMenu.Content
            side="right"
            align="start"
            sideOffset={12}
            className="z-50 min-w-52 rounded-md border bg-popover p-1 text-popover-foreground shadow-md data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95 motion-reduce:animate-none"
          >
            <DropdownMenu.Label className="px-3 py-2 text-xs font-medium text-muted-foreground">
              {item.label}
            </DropdownMenu.Label>
            {item.children.map((child) => {
              const ChildIcon = child.icon;
              const active = child.href === activeHref;
              return (
                <DropdownMenu.Item key={child.href} asChild>
                  <Link
                    href={child.href}
                    onNavigate={(event) => {
                      if (child.href === pathname) event.preventDefault();
                      onNavigate();
                    }}
                    aria-current={active ? 'page' : undefined}
                    className={cn(
                      'flex h-9 items-center gap-3 rounded-md px-3 text-sm font-medium outline-none data-[highlighted]:bg-accent data-[highlighted]:text-accent-foreground',
                      active && 'bg-slate-200 text-slate-950 dark:bg-slate-800 dark:text-slate-50',
                    )}
                  >
                    <ChildIcon aria-hidden="true" className="h-4 w-4 shrink-0" />
                    <span>{child.label}</span>
                  </Link>
                </DropdownMenu.Item>
              );
            })}
          </DropdownMenu.Content>
        </DropdownMenu.Portal>
      </DropdownMenu.Root>
    );
  }

  return (
    <div>
      <button
        type="button"
        aria-expanded={expanded}
        aria-controls={submenuId}
        onClick={() => setExpanded((current) => !current)}
        className={parentClassName}
      >
        <Icon aria-hidden="true" className="h-4 w-4 shrink-0" />
        <span className="min-w-0 flex-1 truncate text-left">{item.label}</span>
        <ChevronRight
          aria-hidden="true"
          className={cn(
            'h-4 w-4 shrink-0 text-slate-400 transition-transform duration-[240ms] motion-reduce:transition-none',
            expanded && 'rotate-90',
          )}
        />
      </button>
      <div
        id={submenuId}
        role="group"
        aria-label={item.label}
        aria-hidden={!expanded}
        inert={!expanded}
        className={cn(
          'grid transition-[grid-template-rows,opacity] duration-[240ms] ease-out motion-reduce:transition-none',
          expanded ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0',
        )}
      >
        <div className="ml-3 min-h-0 overflow-hidden border-l border-slate-200 pl-1 dark:border-slate-800">
          <div className="mt-1 space-y-1">
            {item.children.map((child) => (
              <SidebarNavLink
                key={child.href}
                item={child}
                activeHref={activeHref}
                collapsed={false}
                onNavigate={onNavigate}
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export function SidebarNavItem(props: SidebarNavItemProps) {
  return isSidebarMenu(props.item) ? (
    <SidebarNavGroup {...props} item={props.item} />
  ) : (
    <SidebarNavLink {...props} item={props.item} />
  );
}
