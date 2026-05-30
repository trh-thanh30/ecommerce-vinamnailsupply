import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'Terms & Conditions',
  description: 'Terms and conditions for using and purchasing from MoonShine - Gel & Nails.',
};

export default function TermsPage() {
  return (
    <section className="bg-white px-4 py-12 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-4xl">
        <p className="text-xs font-semibold uppercase tracking-[0.22em] text-primary-400">Legal</p>
        <h1 className="mt-3 text-4xl font-semibold tracking-tight text-zinc-950 sm:text-5xl">
          Terms & Conditions
        </h1>
        <p className="mt-4 text-sm leading-7 text-zinc-600">Last updated: 27 April 2026</p>

        <div className="mt-10 space-y-10 text-sm leading-7 text-zinc-700">
          <section>
            <h2 className="text-xl font-semibold text-zinc-950">Introduction</h2>
            <p className="mt-3">
              The MoonShine - Gel & Nails website is operated for the sale of professional nail and
              beauty supplies. Our contact details are available on the Contact page and in the
              policies linked from this website.
            </p>
            <p className="mt-3">
              By accessing{' '}
              <Link
                href="https://vinamnailsupply.co.uk/"
                target="_blank"
                rel="noopener noreferrer"
                className="text-primary-400 underline underline-offset-4"
              >
                https://vinamnailsupply.co.uk/
              </Link>
              , browsing the website, creating an account, or placing an order, you confirm that you
              have read, understood, and agree to these Terms & Conditions, together with our{' '}
              <Link
                href="/privacy"
                target="_blank"
                rel="noopener noreferrer"
                className="text-primary-400 underline underline-offset-4"
              >
                Privacy Policy
              </Link>
              ,{' '}
              <Link
                href="/cookies"
                target="_blank"
                rel="noopener noreferrer"
                className="text-primary-400 underline underline-offset-4"
              >
                Cookie Policy
              </Link>
              , and{' '}
              <Link href="/shipping" className="text-primary-400 underline underline-offset-4">
                Shipping & Returns
              </Link>
              .
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-zinc-950">Privacy</h2>
            <p className="mt-3">
              Please read our Privacy Policy to understand how we collect, use, share, and protect
              personal information when you use the website or place an order.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-zinc-950">Purchases</h2>
            <p className="mt-3">
              Purchases made through this website are governed by the Terms & Conditions in effect
              on the date of your order. We may update these Terms & Conditions from time to time.
              Any order placed after an update will be subject to the updated terms.
            </p>
            <p className="mt-3">
              You can place orders online through the website. By placing an order, you agree to pay
              the price shown at checkout, including applicable taxes and delivery charges, subject
              to these Terms & Conditions.
            </p>
            <p className="mt-3">
              After you place an order, we may send an email confirmation. This confirmation does
              not guarantee that every item is available or that the order has been accepted. The
              purchase contract is formed only when we accept and dispatch the order.
            </p>
            <p className="mt-3">
              We reserve the right to cancel or refuse an order where products are unavailable,
              payment is not authorised, fraud checks fail, pricing or promotion errors occur, or
              the order may breach these Terms & Conditions. If we cancel an order after payment has
              been taken, we will arrange a refund.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-zinc-950">Prices</h2>
            <p className="mt-3">
              Prices are displayed in pounds sterling unless otherwise stated. Product prices may be
              shown exclusive or inclusive of VAT depending on the website configuration and
              checkout display. Any applicable VAT and delivery charges will be shown before you
              confirm your order.
            </p>
            <p className="mt-3">
              If we discover a pricing error, we may contact you to confirm whether you wish to
              proceed at the corrected price or cancel the order. If we cannot contact you within a
              reasonable time, we may treat the order as cancelled and refund any payment received.
            </p>
            <p className="mt-3">
              Promotions are offered for limited periods and may be changed, withdrawn, or ended at
              any time unless otherwise stated.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-zinc-950">Payment</h2>
            <p className="mt-3">
              Online orders must be paid through the payment methods available at checkout. Payment
              may be processed by third-party payment providers such as Stripe or another configured
              processor. We do not intentionally store full card numbers on our website servers.
            </p>
            <p className="mt-3">
              Order confirmations, invoices, and delivery information may be sent to the email
              address or delivery address provided when placing the order.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-zinc-950">Availability</h2>
            <p className="mt-3">
              We aim to keep product availability accurate, but we cannot guarantee that every
              product shown on the website will be available at all times. If an item becomes
              unavailable after you order, we may contact you to arrange a refund, replacement,
              partial dispatch, or another suitable solution.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-zinc-950">Delivery</h2>
            <p className="mt-3">
              Delivery charges are displayed before you confirm your order at checkout. Most orders
              placed before 2pm Monday to Friday may be dispatched on the same working day, subject
              to payment, stock availability, and warehouse processing. Orders placed after 2pm may
              be dispatched on the next working day. We do not usually dispatch on weekends or bank
              holidays.
            </p>
            <p className="mt-3">
              Delivery estimates are not guaranteed. For more information about dispatch, customs,
              missed deliveries, returns, and refunds, please read our Shipping & Returns page.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-zinc-950">Refunds and returns</h2>
            <p className="mt-3">
              Returned items must be unused, unopened, and in resaleable condition unless they are
              faulty, damaged, or incorrect. If returned items are not in acceptable condition, we
              may refuse a refund or exchange.
            </p>
            <p className="mt-3">
              For non-receipt of goods, please notify us within 60 days of the order date. Reports
              made after this timeframe may not be eligible for investigation or compensation.
            </p>
            <p className="mt-3">
              Refund and return details are set out in our Shipping & Returns page. Nothing in these
              Terms & Conditions affects your statutory rights.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-zinc-950">Accuracy of information</h2>
            <p className="mt-3">
              We try to ensure product descriptions, images, prices, stock information, and other
              website content are accurate. However, to the extent permitted by law, we do not
              guarantee that all website content is error-free, complete, current, or accurate at
              all times.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-zinc-950">Proprietary rights</h2>
            <p className="mt-3">
              Website content, including text, images, product data, layout, branding, and other
              materials, may be protected by copyright, trademark, database rights, and other
              intellectual property rights. You may use website content for personal, non-commercial
              purposes only. You must not copy, reproduce, modify, distribute, or commercially use
              our content without permission.
            </p>
            <p className="mt-3">
              Nothing in these Terms & Conditions grants you a licence to use any trade mark,
              service mark, or branding belonging to MoonShine - Gel & Nails or any third-party
              brand shown on the website.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-zinc-950">Product use</h2>
            <p className="mt-3">
              Some products sold through the website are manufactured by third parties. We are not
              the manufacturer of every product and cannot provide specialist advice for all product
              uses. Customers should read and follow manufacturer instructions, safety warnings, and
              professional guidance before using any product.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-zinc-950">General</h2>
            <p className="mt-3">
              We may suspend or terminate access to the website where a user breaches these Terms &
              Conditions, misuses the website, or acts unlawfully.
            </p>
            <p className="mt-3">
              We may update these Terms & Conditions at any time. Updates take effect when posted on
              this page. Continued use of the website after changes are posted means you accept the
              updated terms.
            </p>
            <p className="mt-3">
              These Terms & Conditions form the agreement between you and MoonShine - Gel & Nails in
              relation to website use and purchases, to the exclusion of other terms proposed by you
              unless we agree otherwise in writing.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-zinc-950">Governing law</h2>
            <p className="mt-3">
              These Terms & Conditions are governed by the laws of England and Wales. The courts of
              England and Wales will have jurisdiction, subject to any mandatory consumer rights
              that apply in your country of residence.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-zinc-950">Contact</h2>
            <div className="mt-3 rounded-lg border border-zinc-200 p-5">
              <p className="font-semibold text-zinc-950">MoonShine - Gel & Nails</p>
              <p>Email: vinamsupply@gmail.com</p>
              <p>Phone: +44 7727 630150</p>
              <p>Address: Regent Street, Liverpool, United Kingdom, L3 7BN</p>
            </div>
          </section>
        </div>
      </div>
    </section>
  );
}
