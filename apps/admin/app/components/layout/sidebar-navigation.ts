import {
  BanknoteArrowDown,
  BanknoteArrowUp,
  Bookmark,
  Building2,
  CirclePile,
  FileText,
  HandCoins,
  Image as ImageIcon,
  LayoutDashboard,
  List,
  MessageSquareText,
  Package,
  PackageSearch,
  Receipt,
  Settings,
  ShoppingCart,
  Tags,
  TicketPercent,
  Truck,
  Upload,
  Users,
  type LucideIcon,
} from 'lucide-react';

export type SidebarLink = {
  label: string;
  href: string;
  icon: LucideIcon;
  activeHrefs?: string[];
  children?: never;
};

export type SidebarMenu = {
  label: string;
  icon: LucideIcon;
  children: SidebarLink[];
  href?: never;
};

export type SidebarItem = SidebarLink | SidebarMenu;

export type SidebarGroup = {
  label: string;
  items: SidebarItem[];
};

export const sidebarGroups: SidebarGroup[] = [
  {
    label: 'Dashboard',
    items: [{ label: 'Overview', href: '/', icon: LayoutDashboard }],
  },
  {
    label: 'Catalog',
    items: [
      {
        label: 'Products',
        icon: Package,
        children: [
          { label: 'Products list', href: '/products', icon: List },
          { label: 'Import products', href: '/products/import', icon: Upload },
        ],
      },
      {
        label: 'Categories',
        icon: Tags,
        children: [
          { label: 'Categories list', href: '/categories', icon: List },
          { label: 'Import categories', href: '/categories/import', icon: Upload },
        ],
      },
      { label: 'Brands', href: '/brands', icon: Bookmark },
      { label: 'Media', href: '/media', icon: ImageIcon },
    ],
  },
  {
    label: 'Operations',
    items: [
      { label: 'Inventory', href: '/inventory', icon: CirclePile },
      { label: 'Inventory Logs', href: '/inventory-logs', icon: PackageSearch },
    ],
  },
  {
    label: 'Sales',
    items: [
      { label: 'Orders', href: '/orders', icon: BanknoteArrowUp },
      { label: 'Order refunds', href: '/order-refunds', icon: BanknoteArrowDown },
      { label: 'Reviews', href: '/reviews', icon: MessageSquareText },
      { label: 'Review reports', href: '/reviews/reports', icon: FileText },
      { label: 'Coupons', href: '/coupons', icon: TicketPercent },
      { label: 'VAT', href: '/vat', icon: Receipt },
      { label: 'Shipping', href: '/shipping', activeHrefs: ['/shipping-fees'], icon: Truck },
    ],
  },
  {
    label: 'Customers',
    items: [
      { label: 'Customers', href: '/customers', icon: Users },
      { label: 'Wholesale Applications', href: '/wholesale-applications', icon: Building2 },
    ],
  },
  {
    label: 'Settings',
    items: [
      { label: 'Profile', href: '/settings/profile', icon: Settings },
      {
        label: 'Storefront',
        icon: ShoppingCart,
        children: [
          { label: 'General settings', href: '/settings/storefront', icon: Settings },
          {
            label: 'Homepage sections',
            href: '/settings/storefront/homepage-sections',
            icon: LayoutDashboard,
          },
          { label: 'Banners', href: '/settings/banner', icon: ImageIcon },
        ],
      },
      { label: 'Invoice settings', href: '/settings/invoice', icon: Receipt },
      { label: 'Loyalty points', href: '/settings/loyalty-points', icon: HandCoins },
    ],
  },
];

export function isSidebarMenu(item: SidebarItem): item is SidebarMenu {
  return Array.isArray(item.children);
}

function doesPathMatch(pathname: string, href: string) {
  return href === '/' ? pathname === '/' : pathname === href || pathname.startsWith(`${href}/`);
}

export function getActiveSidebarHref(pathname: string) {
  return sidebarGroups
    .flatMap((group) =>
      group.items.flatMap((item) => (isSidebarMenu(item) ? item.children : [item])),
    )
    .flatMap((item) =>
      [item.href, ...(item.activeHrefs ?? [])].map((route) => ({ route, href: item.href })),
    )
    .filter((item) => doesPathMatch(pathname, item.route))
    .sort((a, b) => b.route.length - a.route.length)[0]?.href;
}
