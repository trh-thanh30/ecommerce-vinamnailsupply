import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Shipping & Returns',
  description:
    'Shipping, returns, refunds, and cancellation information for MoonShine - Gel & Nails.',
};

const internationalLocations = [
  'Belgium',
  'Croatia',
  'Denmark',
  'France',
  'Germany',
  'Greece',
  'Guernsey',
  'Italy',
  'Isle of Wight',
  'Republic of Ireland',
  'Isle of Man',
  'Jersey',
  'Latvia',
  'Lithuania',
  'Netherlands',
  'Portugal',
  'Spain',
  'Sweden',
  'Switzerland',
];

export default function ShippingPage() {
  return (
    <section className="bg-white px-4 py-12 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-4xl">
        <p className="text-xs font-semibold uppercase tracking-[0.22em] text-primary-400">
          Customer Care
        </p>
        <h1 className="mt-3 text-4xl font-semibold tracking-tight text-zinc-950 sm:text-5xl">
          Shipping & Returns
        </h1>
        <p className="mt-4 text-sm leading-7 text-zinc-600">Last updated: 27 April 2026</p>

        <div className="mt-10 space-y-10 text-sm leading-7 text-zinc-700">
          <section>
            <h2 className="text-xl font-semibold text-zinc-950">International shipping</h2>
            <p className="mt-3">We may ship to selected international destinations, including:</p>
            <div className="mt-4 flex flex-wrap gap-2">
              {internationalLocations.map((location) => (
                <span
                  key={location}
                  className="rounded-full border border-zinc-200 px-3 py-1 text-xs font-medium text-zinc-700"
                >
                  {location}
                </span>
              ))}
            </div>
            <p className="mt-4">
              If your country is not listed, please contact us at vinamsupply@gmail.com before
              placing an order.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-zinc-950">Customs and taxes</h2>
            <p className="mt-3">
              International orders may be dispatched on a Delivery Duties Unpaid basis. This means
              your order may be liable for customs duties, import fees, and local taxes when it
              arrives in your country.
            </p>
            <p className="mt-3">
              Where duties or taxes apply, you are responsible for paying these costs before your
              order can be released by customs and delivered.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-zinc-950">Failure to pay duties and taxes</h2>
            <p className="mt-3">
              If duties, taxes, or customs charges are not paid and your order is returned to us,
              you may be responsible for return shipping, handling, or carrier charges. These costs
              may be deducted from any refund due.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-zinc-950">Delivery</h2>
            <p className="mt-3">
              Orders can be delivered to the address provided at checkout. Some deliveries may
              require a signature, except for small items that can be posted through a letterbox.
              Please keep your order receipt in case you need to request a return, exchange, or
              refund.
            </p>
            <p className="mt-3">
              Delivery charges are calculated during checkout. You will be able to review the
              delivery charge before placing your order. The charge may depend on VAT, product
              weight, order size, destination, and selected delivery service.
            </p>
            <p className="mt-3">
              Delivery times depend on product availability, delivery service availability, and
              courier schedules. Small items may be delivered by Royal Mail or another suitable
              carrier. Orders requiring next working day delivery should be placed before 2pm.
            </p>
            <p className="mt-3">
              Where possible, orders placed before 2pm may be dispatched on the same working day.
              Stock shortages or warehouse delays may occasionally affect dispatch. If an item is
              out of stock, we may contact you to arrange a refund, replacement, or partial dispatch
              of the remaining items.
            </p>
            <p className="mt-3">
              Delivery estimates are not guaranteed. We are not responsible for indirect costs,
              losses, or damages caused by a delivery estimate not being met. Risk in the goods
              passes to you when the goods are delivered.
            </p>
            <p className="mt-3">
              If you miss a delivery, the carrier may attempt redelivery or return the parcel to us
              according to its own process. If the order is returned after missed deliveries, you
              may need to pay delivery costs again before we can resend it.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-zinc-950">Force majeure</h2>
            <p className="mt-3">
              We are not liable for costs, losses, delays, damage, or defects caused by
              circumstances beyond our reasonable control, including courier disruption, severe
              weather, customs delays, strikes, technical outages, or other events outside our
              control.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-zinc-950">Returns and refunds</h2>
            <p className="mt-3">
              If you need to return an unwanted product, contact us at vinamsupply@gmail.com or +44
              7727 630150 within 10 days of receiving your order. Returned products must be
              unopened, unused, in resaleable condition, and accompanied by proof of purchase.
            </p>
            <p className="mt-3">
              Unless the product is faulty or incorrect, you are responsible for return postage. We
              recommend using a secure tracked or signed delivery service because we are not
              responsible for returned items until they reach us.
            </p>
            <p className="mt-3">
              If an item is faulty, damaged, or incorrect, contact us within 14 days of receiving
              the order. We may arrange a refund, replacement, or exchange after reviewing the
              issue. Please include your order number, photos where relevant, and proof of purchase.
            </p>
            <p className="mt-3">
              Gel polishes, polishes, and similar beauty products may not be refundable unless they
              are damaged, defective, or incorrect. Please contact us for authorisation before
              sending these items back.
            </p>
            <div className="mt-4 rounded-lg border border-zinc-200 p-5">
              <p className="font-semibold text-zinc-950">Return address</p>
              <p>MoonShine - Gel & Nails</p>
              <p>Regent Street, Liverpool, United Kingdom, L3 7BN</p>
            </div>
            <p className="mt-3">This returns policy does not affect your statutory rights.</p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-zinc-950">Cancellation of orders</h2>
            <p className="mt-3">
              You may cancel your order before it has been dispatched. If payment has already been
              taken, we will arrange a refund where cancellation is confirmed before shipping.
            </p>
            <p className="mt-3">
              Orders placed before 2pm may be processed and sent for delivery on the same working
              day, so please contact us as soon as possible if you need to cancel or amend an order.
            </p>
            <p className="mt-3">
              For non-receipt of goods, please notify us within 60 days of the order date. Reports
              made after this timeframe may not be eligible for investigation or compensation.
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
