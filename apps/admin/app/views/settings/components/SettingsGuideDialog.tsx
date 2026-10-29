'use client';

import { Button } from '@repo/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@repo/ui/dialog';
import { HelpCircle } from 'lucide-react';

type SettingsGuideType = 'loyalty' | 'storefront' | 'invoice' | 'vat';

interface SettingsGuideDialogProps {
  guide: SettingsGuideType;
}

const guides: Record<
  SettingsGuideType,
  {
    title: string;
    description: string;
    sections: Array<{
      title: string;
      items: string[];
    }>;
  }
> = {
  loyalty: {
    title: 'Loyalty points guide',
    description: 'How earning, redemption, customer access, and checkout deduction work.',
    sections: [
      {
        title: 'Setup order',
        items: [
          'Enable loyalty globally before customers can earn or redeem points.',
          'Set how much a customer must spend to earn 1 point.',
          'Set the GBP value of 1 point when customers redeem at checkout.',
          'Enable loyalty per registered customer, or use the customer access table to update many customers.',
        ],
      },
      {
        title: 'Redemption rules',
        items: [
          'Minimum points controls the smallest amount a customer can redeem.',
          'Max order discount limits how much of an order can be discounted by points.',
          'Order total mode can apply points against products plus shipping.',
          'Product subtotal mode limits points to product value before shipping.',
          'Coupon stacking decides whether a customer can combine coupon discount and points.',
        ],
      },
      {
        title: 'Checkout behavior',
        items: [
          'Stripe card orders deduct points only after Stripe confirms payment success.',
          'Cash on delivery orders deduct points when the COD order is created.',
          'Zero-total orders deduct points inside the paid order transaction.',
          'A redeem ledger is linked to the order, so the same order is not deducted twice.',
        ],
      },
    ],
  },
  storefront: {
    title: 'Storefront settings guide',
    description:
      'How homepage counts, header categories, and footer content affect the storefront.',
    sections: [
      {
        title: 'Homepage and header',
        items: [
          'Best sellers, latest, and most viewed product counts control how many products appear on homepage sections.',
          'Header navbar categories controls the categories shown on the storefront navbar.',
          'Leaving header categories empty keeps the default storefront category order.',
          'Selecting a parent category keeps the parent in the navbar and its children in the dropdown.',
        ],
      },
      {
        title: 'Preview before saving',
        items: [
          'Use the client navbar preview to check desktop and mobile display.',
          'Desktop preview shows horizontal scrolling when links are too long.',
          'Mobile preview shows the drawer menu and expandable child categories.',
        ],
      },
      {
        title: 'Footer',
        items: [
          'Footer links should use valid storefront paths or full URLs.',
          'Footer phone, email, and address are reused by the public footer and wholesale contact buttons.',
          'Business hours are displayed line-by-line in the public footer.',
          'Social URLs are used by their matching social platform icons in the footer and product details.',
        ],
      },
    ],
  },
  invoice: {
    title: 'Invoice settings guide',
    description: 'How invoice labels, branding, templates, and preview work.',
    sections: [
      {
        title: 'Brand and content',
        items: [
          'Brand name, seller name, business address, and contact email appear on generated invoices.',
          'Invoice labels let you rename fields such as customer, products, subtotal, and grand total.',
          'Footer note and payment note are shown in the invoice output when supported by the template.',
        ],
      },
      {
        title: 'Template styling',
        items: [
          'Template key selects the invoice layout.',
          'Each template can have its own primary, secondary, and accent colors.',
          'Font selection affects generated invoice rendering.',
          'SKU and payment status toggles control whether those details appear on the invoice.',
        ],
      },
      {
        title: 'Preview and save',
        items: [
          'Live preview uses sample order data, so it is for layout validation only.',
          'Save settings before expecting new invoices to use the updated configuration.',
          'Existing generated PDFs may not automatically change unless regenerated.',
        ],
      },
    ],
  },
  vat: {
    title: 'VAT settings guide',
    description: 'How VAT configuration affects your store display.',
    sections: [
      {
        title: 'Display rules',
        items: [
          'Enable VAT to show the VAT portion included in product prices.',
          'Set a VAT rate to extract the tax amount shown in cart, checkout, order summaries, and invoices.',
          'Configure custom labels for "VAT" and "included" wording to match your local regulations.',
        ],
      },
    ],
  },
};

export function SettingsGuideDialog({ guide }: SettingsGuideDialogProps) {
  const content = guides[guide];

  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button type="button" variant="outline" className="w-full justify-start gap-2 sm:w-auto">
          <HelpCircle className="h-4 w-4" />
          Guide
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[85vh] w-[calc(100vw-2rem)] max-w-3xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{content.title}</DialogTitle>
          <DialogDescription>{content.description}</DialogDescription>
        </DialogHeader>

        <div className="space-y-5">
          {content.sections.map((section) => (
            <section key={section.title} className="rounded-lg border bg-surface-subtle p-4">
              <h3 className="text-sm font-semibold text-foreground">{section.title}</h3>
              <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
                {section.items.map((item) => (
                  <li key={item} className="flex gap-2">
                    <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
}
