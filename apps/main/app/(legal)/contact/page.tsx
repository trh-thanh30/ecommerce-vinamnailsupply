import type { Metadata } from 'next';
import { Clock, Mail, MapPin, Phone } from 'lucide-react';

export const metadata: Metadata = {
  title: 'Contact Us',
  description: 'Contact MoonShine - Gel & Nails for order support, product questions, and returns.',
};

const contactItems = [
  {
    icon: Mail,
    label: 'Email',
    value: 'vinamsupply@gmail.com',
    href: 'mailto:vinamsupply@gmail.com',
  },
  {
    icon: Phone,
    label: 'Phone',
    value: '+44 7727 630150',
    href: 'tel:+447727630150',
  },
  {
    icon: MapPin,
    label: 'Address',
    value: 'Regent Street, Liverpool, United Kingdom, L3 7BN',
  },
  {
    icon: Clock,
    label: 'Opening hours',
    value: 'Mon - Fri: 9am - 6pm. Sat: 10am - 4pm.',
  },
];

export default function ContactPage() {
  return (
    <section className="bg-white px-4 py-12 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-4xl">
        <p className="text-xs font-semibold uppercase tracking-[0.22em] text-primary-400">
          Customer Care
        </p>
        <h1 className="mt-3 text-4xl font-semibold tracking-tight text-zinc-950 sm:text-5xl">
          Contact Us
        </h1>
        <p className="mt-4 max-w-2xl text-sm leading-7 text-zinc-600">
          Need help with an order, return, delivery, or product question? Contact us using the
          details below and include your order number where relevant.
        </p>

        <div className="mt-10 grid gap-4 sm:grid-cols-2">
          {contactItems.map((item) => {
            const Icon = item.icon;
            const content = (
              <>
                <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary-50 text-primary-500">
                  <Icon size={18} />
                </span>
                <span>
                  <span className="block text-sm font-semibold text-zinc-950">{item.label}</span>
                  <span className="mt-1 block text-sm leading-6 text-zinc-600">{item.value}</span>
                </span>
              </>
            );

            if (item.href) {
              return (
                <a
                  key={item.label}
                  href={item.href}
                  className="flex gap-4 rounded-lg border border-zinc-200 p-5 transition hover:border-primary-300 hover:bg-primary-50/30"
                >
                  {content}
                </a>
              );
            }

            return (
              <div key={item.label} className="flex gap-4 rounded-lg border border-zinc-200 p-5">
                {content}
              </div>
            );
          })}
        </div>

        <div className="mt-10 rounded-lg border border-zinc-200 p-5">
          <h2 className="text-xl font-semibold text-zinc-950">Before contacting us</h2>
          <p className="mt-3 text-sm leading-7 text-zinc-700">
            For order support, please include your order number, the email used at checkout, and a
            short description of the issue. For damaged or incorrect items, include photos where
            possible so we can review the issue faster.
          </p>
        </div>
      </div>
    </section>
  );
}
