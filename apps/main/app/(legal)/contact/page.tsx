import type { Metadata } from 'next';
import ContactInfo from './components/ContactInfo';
import ContactForm from './components/ContactForm';

export const metadata: Metadata = {
  title: 'Contact Us',
  description: 'Contact MoonShine - Gel & Nails for order support, product questions, and returns.',
};

export default function ContactPage() {
  return (
    <section className="bg-white px-4 py-12 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-5xl">
        <p className="text-xs font-semibold uppercase tracking-[0.22em] text-primary-400">
          Customer Care
        </p>
        <h1 className="mt-3 text-4xl font-semibold tracking-tight text-zinc-950 sm:text-5xl uppercase">
          Contact Us
        </h1>
        <p className="mt-4 max-w-2xl text-sm leading-7 text-zinc-600">
          Need help with an order, return, delivery, or product question? Contact us using the form
          or the details below and include your order number where relevant.
        </p>

        <div className="mt-10 grid gap-8 lg:grid-cols-5 items-stretch">
          {/* Left Side: Contact details */}
          <div className="lg:col-span-3 flex flex-col justify-between gap-6">
            <ContactInfo />

            <div className="rounded-none border border-zinc-200 p-5 bg-zinc-50/20">
              <h2 className="text-sm font-bold text-zinc-950 uppercase tracking-wider">
                Before contacting us
              </h2>
              <p className="mt-3 text-xs leading-6 text-zinc-700">
                For order support, please include your order number, the email used at checkout, and
                a short description of the issue. For damaged or incorrect items, include photos
                where possible so we can review the issue faster.
              </p>
            </div>
          </div>

          {/* Right Side: Contact Form */}
          <div className="lg:col-span-2">
            <ContactForm />
          </div>
        </div>
      </div>
    </section>
  );
}
