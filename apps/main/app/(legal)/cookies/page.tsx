import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'Cookie Policy',
  description: 'How MoonShine - Gel & Nails uses cookies and similar technologies.',
};

const cookieCategories = [
  {
    title: 'Technical or functional cookies',
    body: 'These cookies are required for the website to work correctly. They support features such as account login, session security, shopping cart, checkout, payment flow, fraud prevention, and remembering your cookie preferences. We may place these cookies without asking for consent because they are necessary for the service you request.',
  },
  {
    title: 'Statistics cookies',
    body: 'Statistics cookies help us understand how visitors use the website, which pages are useful, and where the shopping experience can be improved. We will only use these cookies if you allow analytics or statistics cookies in the cookie preference panel.',
  },
  {
    title: 'Marketing and tracking cookies',
    body: 'Marketing cookies may be used to measure advertising performance, support remarketing, build campaign audiences, or show more relevant promotions across advertising platforms. We will only use these cookies if you allow marketing cookies.',
  },
  {
    title: 'Social media and embedded content',
    body: 'If we embed social media content, videos, maps, reviews, or similar third-party content, those services may place their own cookies or collect usage information. Optional third-party content will be handled according to your cookie preferences where technically possible.',
  },
];

const placedCookies = [
  {
    service: 'MoonShine store',
    purpose: 'Functional',
    description:
      'Used for login state, guest identity, basket, checkout, security, and remembering cookie consent.',
  },
  {
    service: 'Stripe or payment providers',
    purpose: 'Functional',
    description:
      'May be used during checkout to process payments, prevent fraud, and keep the payment flow secure.',
  },
  {
    service: 'Analytics services',
    purpose: 'Statistics',
    description:
      'Reserved for tools such as Google Analytics if they are added in the future. These will require analytics consent.',
  },
  {
    service: 'Advertising services',
    purpose: 'Marketing',
    description:
      'Reserved for tools such as Google Ads, Meta Pixel, or TikTok Pixel if they are added in the future. These will require marketing consent.',
  },
  {
    service: 'Miscellaneous',
    purpose: 'Pending investigation',
    description:
      'Any newly added third-party service should be reviewed and assigned to the correct cookie category before production use.',
  },
];

const rights = [
  'You may ask why your personal data is needed and how long it will be retained.',
  'You may request access to personal data we hold about you.',
  'You may ask us to correct, complete, delete, or restrict your personal data where applicable.',
  'Where processing is based on consent, you may withdraw that consent.',
  'You may request transfer of your personal data to another controller where applicable.',
  'You may object to certain processing unless we have lawful grounds to continue.',
];

export default function CookiePolicyPage() {
  return (
    <section className="bg-white px-4 py-12 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-4xl">
        <p className="text-xs font-semibold uppercase tracking-[0.22em] text-primary-400">Legal</p>
        <h1 className="mt-3 text-4xl font-semibold tracking-tight text-zinc-950 sm:text-5xl">
          Cookie Policy
        </h1>
        <p className="mt-4 text-sm leading-7 text-zinc-600">
          Last updated: 27 April 2026. This Cookie Policy applies to visitors in the United Kingdom
          and to other visitors where applicable law requires cookie information or consent.
        </p>

        <div className="mt-10 space-y-10 text-sm leading-7 text-zinc-700">
          <section>
            <h2 className="text-xl font-semibold text-zinc-950">1. Introduction</h2>
            <p className="mt-3">
              Our website,{' '}
              <Link
                href="https://vinamnailsupply.co.uk/"
                target="_blank"
                rel="noopener noreferrer"
                className="text-primary-400 underline underline-offset-4"
              >
                https://vinamnailsupply.co.uk/
              </Link>
              , uses cookies and similar technologies. For convenience, this policy refers to
              cookies, local storage, scripts, pixels, and similar browser technologies together as
              cookies. Some cookies are placed by us and some may be placed by third-party services
              we use to operate the store, process payments, measure performance, or support future
              advertising.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-zinc-950">2. What are cookies?</h2>
            <p className="mt-3">
              A cookie is a small file stored by your browser on your computer, phone, tablet, or
              other device. Cookies can remember information about your visit and may send that
              information back to our website or to the relevant third-party service on a later
              visit.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-zinc-950">3. What are scripts?</h2>
            <p className="mt-3">
              A script is website code that helps the site function, respond to your actions, load
              features, and connect to services such as payment, analytics, or security tools. A
              script may run on our servers or on your device.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-zinc-950">
              4. What are pixels or web beacons?
            </h2>
            <p className="mt-3">
              A pixel or web beacon is a small invisible image or code snippet that can be used to
              understand whether a page was viewed, whether an action was completed, or whether an
              advertising campaign performed correctly.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-zinc-950">5. Cookie categories</h2>
            <div className="mt-4 grid gap-4">
              {cookieCategories.map((item) => (
                <article key={item.title} className="rounded-lg border border-zinc-200 p-5">
                  <h3 className="text-base font-semibold text-zinc-950">{item.title}</h3>
                  <p className="mt-2">{item.body}</p>
                </article>
              ))}
            </div>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-zinc-950">6. Placed cookies and services</h2>
            <div className="mt-4 overflow-hidden rounded-lg border border-zinc-200">
              <div className="grid grid-cols-1 bg-zinc-50 text-xs font-semibold uppercase tracking-[0.16em] text-zinc-500 sm:grid-cols-[1fr_0.8fr_2fr]">
                <div className="border-b border-zinc-200 px-4 py-3 sm:border-r">Service</div>
                <div className="border-b border-zinc-200 px-4 py-3 sm:border-r">Purpose</div>
                <div className="border-b border-zinc-200 px-4 py-3">Description</div>
              </div>
              {placedCookies.map((item) => (
                <div
                  key={item.service}
                  className="grid grid-cols-1 border-b border-zinc-200 last:border-b-0 sm:grid-cols-[1fr_0.8fr_2fr]"
                >
                  <div className="px-4 py-4 font-semibold text-zinc-950 sm:border-r">
                    {item.service}
                  </div>
                  <div className="px-4 py-4 text-zinc-600 sm:border-r">{item.purpose}</div>
                  <div className="px-4 py-4">{item.description}</div>
                </div>
              ))}
            </div>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-zinc-950">7. Consent</h2>
            <p className="mt-3">
              When you visit our website for the first time, we show a cookie preference pop-up. If
              you select Accept, you allow all optional cookie categories. If you select Deny, only
              necessary cookies are used. If you save custom preferences, we use only the categories
              you selected.
            </p>
            <div className="mt-4 rounded-lg border border-zinc-200 p-5">
              <h3 className="text-base font-semibold text-zinc-950">
                Manage your consent settings
              </h3>
              <ul className="mt-3 space-y-2">
                <li>Functional: always active</li>
                <li>Statistics: optional</li>
                <li>Marketing: optional</li>
              </ul>
              <p className="mt-3">
                You can change your choices at any time by using the Cookie Settings link in the
                footer.
              </p>
            </div>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-zinc-950">
              8. Enabling, disabling, and deleting cookies
            </h2>
            <p className="mt-3">
              You can use your browser settings to delete cookies automatically or manually, block
              certain cookies, or ask your browser to notify you before cookies are placed. If you
              disable all cookies, parts of the website may not work correctly. If you delete
              cookies from your browser, we may ask for your cookie preferences again on your next
              visit.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-zinc-950">
              9. Your rights with respect to personal data
            </h2>
            <p className="mt-3">
              You may have the following rights depending on where you live and which laws apply:
            </p>
            <ul className="mt-3 list-disc space-y-2 pl-5">
              {rights.map((right) => (
                <li key={right}>{right}</li>
              ))}
            </ul>
            <p className="mt-3">
              If you have a complaint about how your data is handled, you can contact us first. You
              may also have the right to complain to the Information Commissioner&apos;s Office
              (ICO) in the United Kingdom.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-zinc-950">10. Contact details</h2>
            <div className="mt-3 rounded-lg border border-zinc-200 p-5">
              <p className="font-semibold text-zinc-950">MoonShine - Gel & Nails</p>
              <p>Regent Street, Liverpool, United Kingdom, L3 7BN</p>
              <p>
                Website:{' '}
                <Link
                  href="https://vinamnailsupply.co.uk/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-primary-400 underline underline-offset-4"
                >
                  https://vinamnailsupply.co.uk/
                </Link>
              </p>
              <p>Email: vinamsupply@gmail.com</p>
              <p>Phone: +44 7727 630150</p>
            </div>
          </section>
        </div>
      </div>
    </section>
  );
}
