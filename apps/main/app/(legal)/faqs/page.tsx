import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'FAQs',
  description: 'Frequently asked questions about orders, delivery, returns, and payments.',
};

const faqs = [
  {
    question: 'How long does delivery take?',
    answer:
      'Delivery times depend on product availability, destination, and the delivery service selected at checkout. Orders placed before 2pm on a working day may be dispatched the same day where stock and payment checks allow.',
  },
  {
    question: 'Do you ship internationally?',
    answer:
      'We may ship to selected international destinations. International orders may be subject to customs duties, import fees, and local taxes payable by the customer.',
  },
  {
    question: 'Can I return an unwanted product?',
    answer:
      'Unwanted products should be unopened, unused, in resaleable condition, and accompanied by proof of purchase. Please contact us within 10 days of receiving your order before sending anything back.',
  },
  {
    question: 'Can I return gel polish or polish?',
    answer:
      'Gel polishes, polishes, and similar beauty products may not be refundable unless damaged, defective, or incorrect. Please contact us first for authorisation.',
  },
  {
    question: 'What should I do if my item is damaged or incorrect?',
    answer:
      'Contact us within 14 days of receiving your order. Include your order number, details of the issue, and photos where possible so we can arrange a refund, replacement, or exchange if appropriate.',
  },
  {
    question: 'Can I cancel my order?',
    answer:
      'You can request cancellation before dispatch. Orders placed before 2pm may be processed quickly, so contact us as soon as possible if you need to cancel or amend an order.',
  },
  {
    question: 'What payment methods do you accept?',
    answer:
      'Available payment methods are shown at checkout. Online payments may be processed by Stripe or another configured payment provider.',
  },
  {
    question: 'Do I need an account to place an order?',
    answer:
      'Account requirements may depend on the checkout configuration. If guest checkout is available, you can place an order without creating an account.',
  },
  {
    question: 'Who should I contact about a missing order?',
    answer:
      'Contact us as soon as possible with your order number. Non-receipt reports should be made within 60 days of the order date.',
  },
];

export default function FaqsPage() {
  return (
    <section className="bg-white px-4 py-12 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-4xl">
        <p className="text-xs font-semibold uppercase tracking-[0.22em] text-primary-400">
          Customer Care
        </p>
        <h1 className="mt-3 text-4xl font-semibold tracking-tight text-zinc-950 sm:text-5xl">
          FAQs
        </h1>
        <p className="mt-4 max-w-2xl text-sm leading-7 text-zinc-600">
          Quick answers about ordering, delivery, returns, refunds, and account support.
        </p>

        <div className="mt-10 divide-y divide-zinc-200 rounded-lg border border-zinc-200">
          {faqs.map((faq) => (
            <details key={faq.question} className="group p-5">
              <summary className="cursor-pointer list-none text-base font-semibold text-zinc-950">
                <span className="flex items-center justify-between gap-4">
                  {faq.question}
                  <span className="text-primary-400 transition group-open:rotate-45">+</span>
                </span>
              </summary>
              <p className="mt-3 text-sm leading-7 text-zinc-700">{faq.answer}</p>
            </details>
          ))}
        </div>

        <div className="mt-10 rounded-lg border border-zinc-200 p-5 text-sm leading-7 text-zinc-700">
          <h2 className="text-xl font-semibold text-zinc-950">Still need help?</h2>
          <p className="mt-3">
            Contact us through the{' '}
            <Link href="/contact" className="text-primary-400 underline underline-offset-4">
              Contact Us
            </Link>{' '}
            page. For delivery and returns detail, read our{' '}
            <Link href="/shipping" className="text-primary-400 underline underline-offset-4">
              Shipping & Returns
            </Link>{' '}
            policy.
          </p>
        </div>
      </div>
    </section>
  );
}
