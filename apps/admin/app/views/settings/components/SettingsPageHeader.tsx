'use client';

import { Button } from '@repo/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@repo/ui/popover';
import { Calculator, FileText, HandCoins, Images, Menu, Store, UserCircle } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import { SettingsGuideDialog } from './SettingsGuideDialog';

const settingsItems = [
  {
    href: '/settings/profile',
    label: 'Profile Setting',
    description: 'Account info and password',
    icon: UserCircle,
  },
  {
    href: '/settings/storefront',
    label: 'Storefront Setting',
    description: 'Storefront appearance and behavior',
    icon: Store,
  },
  {
    href: '/settings/vat',
    label: 'VAT Setting',
    description: 'VAT rates and display rules',
    icon: Calculator,
  },
  {
    href: '/settings/banner',
    label: 'Banner Setting',
    description: 'Homepage hero banners',
    icon: Images,
  },
  {
    href: '/settings/invoice',
    label: 'Invoice Setting',
    description: 'Invoice template and PDF content',
    icon: FileText,
  },
  {
    href: '/settings/loyalty-points',
    label: 'Loyalty Points Setting',
    description: 'Manage loyalty point policies and rules',
    icon: HandCoins,
  },
];

interface SettingsPageHeaderProps {
  title: string;
  description: string;
  guide?: 'storefront' | 'invoice' | 'loyalty' | 'vat';
  children?: React.ReactNode;
}

export function SettingsPageHeader({
  description,
  guide,
  title,
  children,
}: SettingsPageHeaderProps) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
      <div className="space-y-1">
        <h1 className="text-3xl font-bold tracking-tight">{title}</h1>
        <p className="text-sm text-muted-foreground">{description}</p>
      </div>

      <div className="flex flex-col gap-2 sm:flex-row">
        {children}
        {guide && <SettingsGuideDialog guide={guide} />}
        <Popover open={open} onOpenChange={setOpen}>
          <PopoverTrigger asChild>
            <Button
              type="button"
              variant="outline"
              className="w-full justify-start gap-2 sm:w-auto"
            >
              <Menu className="h-4 w-4" />
              Settings Menu
            </Button>
          </PopoverTrigger>
          <PopoverContent align="end" className="w-72 p-2">
            <div className="px-2 py-1.5">
              <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                Settings
              </p>
            </div>
            <div className="space-y-1">
              {settingsItems.map((item) => {
                const Icon = item.icon;
                const active = pathname === item.href || pathname.startsWith(`${item.href}/`);

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setOpen(false)}
                    className={[
                      'flex items-start gap-3 rounded-md px-3 py-2 text-sm transition-colors',
                      active ? 'bg-accent text-accent-foreground' : 'hover:bg-accent',
                    ].join(' ')}
                  >
                    <Icon className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
                    <span className="min-w-0">
                      <span className="block font-medium">{item.label}</span>
                      <span className="block text-xs text-muted-foreground">
                        {item.description}
                      </span>
                    </span>
                  </Link>
                );
              })}
            </div>
          </PopoverContent>
        </Popover>
      </div>
    </div>
  );
}
