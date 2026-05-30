import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'Privacy Policy',
  description: 'How MoonShine - Gel & Nails collects, uses, shares, and protects customer data.',
};

const accessRights = [
  'See what personal data we hold about you, if any.',
  'Ask us to change or correct personal data we hold about you.',
  'Ask us to delete personal data we hold about you where applicable.',
  'Tell us about any concern you have regarding our use of your data.',
  'Opt out of future marketing emails where marketing messages are sent.',
];

export default function PrivacyPolicyPage() {
  return (
    <section className="bg-white px-4 py-12 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-4xl">
        <p className="text-xs font-semibold uppercase tracking-[0.22em] text-primary-400">Legal</p>
        <h1 className="mt-3 text-4xl font-semibold tracking-tight text-zinc-950 sm:text-5xl">
          Privacy Policy
        </h1>
        <p className="mt-4 text-sm leading-7 text-zinc-600">Last updated: 27 April 2026</p>

        <div className="mt-10 space-y-10 text-sm leading-7 text-zinc-700">
          <section>
            <p>
              This Privacy Policy explains the privacy practices for{' '}
              <Link
                href="https://vinamnailsupply.co.uk/"
                target="_blank"
                rel="noopener noreferrer"
                className="text-primary-400 underline underline-offset-4"
              >
                https://vinamnailsupply.co.uk/
              </Link>{' '}
              and the MoonShine - Gel & Nails online store. It applies to information collected
              through this website, including information you provide when creating an account,
              placing an order, contacting us, subscribing to updates, or using our services.
            </p>
            <p className="mt-3">This policy explains:</p>
            <ul className="mt-3 list-disc space-y-2 pl-5">
              <li>What personal information we collect and how we use it.</li>
              <li>What choices you have regarding the use of your data.</li>
              <li>How we protect your information.</li>
              <li>How you can correct inaccuracies or contact us about your information.</li>
            </ul>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-zinc-950">
              Information collection, use, and sharing
            </h2>
            <p className="mt-3">
              We collect information that you voluntarily provide to us through the website, by
              email, by phone, through customer support, or through other direct contact. This may
              include your name, email address, phone number, billing address, shipping address,
              account details, order details, support messages, and information needed to process an
              order.
            </p>
            <p className="mt-3">
              We use this information to respond to you, process and deliver orders, provide account
              services, handle customer support, prevent fraud, improve the store, and communicate
              with you about your purchases or service requests.
            </p>
            <p className="mt-3">
              We do not sell or rent your personal information. We share information only where
              needed to operate the store, fulfil your request, process payments, ship orders,
              provide support, comply with law, or protect our rights and customers.
            </p>
            <p className="mt-3">
              Unless you ask us not to, we may contact you by email about specials, new products,
              services, updates, or changes to this Privacy Policy, where this is permitted by law
              and your marketing preferences.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-zinc-950">
              Your access to and control over information
            </h2>
            <p className="mt-3">
              You may contact us at any time using the contact details below to:
            </p>
            <ul className="mt-3 list-disc space-y-2 pl-5">
              {accessRights.map((right) => (
                <li key={right}>{right}</li>
              ))}
            </ul>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-zinc-950">Security</h2>
            <p className="mt-3">
              We take precautions to protect your information. When you submit sensitive information
              through the website, we use technical and organisational measures designed to protect
              that information both online and offline.
            </p>
            <p className="mt-3">
              Where sensitive information is transmitted online, it should be encrypted and sent
              over HTTPS. You can usually verify this by looking for the lock icon in your browser
              or by checking that the page address begins with https.
            </p>
            <p className="mt-3">
              We restrict access to personal information to people and service providers who need it
              to perform specific tasks such as billing, order fulfilment, fraud prevention,
              delivery, account support, or customer service.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-zinc-950">Orders</h2>
            <p className="mt-3">
              When you place an order, we request information needed to complete the purchase. This
              may include contact information such as your name, email address, phone number,
              billing address, and shipping address. Payment information is handled by our payment
              providers, such as Stripe or another configured payment processor.
            </p>
            <p className="mt-3">
              We use order information for billing, payment processing, delivery, customer support,
              returns, fraud prevention, and keeping order records. If we have trouble processing an
              order, we may use your contact information to reach you.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-zinc-950">Cookies</h2>
            <p className="mt-3">
              We use cookies and similar technologies on this website. Cookies help the store work
              correctly, keep you signed in, remember your cart, support checkout, remember your
              preferences, and improve your shopping experience.
            </p>
            <p className="mt-3">
              Optional analytics or marketing cookies will only be used after you give consent
              through the cookie preference panel. Some business partners or third-party services
              may use their own cookies, for example payment, analytics, advertising, or embedded
              content providers. We do not control third-party cookies outside the settings and
              tools those providers make available.
            </p>
            <p className="mt-3">
              For more detail about cookie categories and consent choices, read our{' '}
              <Link
                href="/cookies"
                target="_blank"
                rel="noopener noreferrer"
                className="text-primary-400 underline underline-offset-4"
              >
                Cookie Policy
              </Link>
              .
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-zinc-950">Sharing</h2>
            <p className="mt-3">
              We may use outside providers to help run the store, including payment processors,
              shipping or delivery companies, hosting providers, email providers, fraud prevention
              services, analytics services, and customer support tools. These providers receive only
              the information needed to provide their services and are not permitted to use personal
              information for unrelated purposes.
            </p>
            <p className="mt-3">
              We may share aggregated or anonymised information that does not identify individual
              customers for reporting, analytics, or business planning.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-zinc-950">Links</h2>
            <p className="mt-3">
              This website may contain links to other sites. We are not responsible for the content
              or privacy practices of those sites. When you leave our website, we encourage you to
              read the privacy policy of any other site that collects personal information.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-zinc-950">Surveys and contests</h2>
            <p className="mt-3">
              From time to time, we may request information through surveys, giveaways, promotions,
              or contests. Participation is voluntary. Information requested may include contact
              details such as name, email address, phone number, or delivery address, and may be
              used to notify winners, deliver prizes, monitor campaign performance, or improve the
              store.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-zinc-950">Updates</h2>
            <p className="mt-3">
              This Privacy Policy may change from time to time. Updates will be posted on this page
              with a new last updated date.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-zinc-950">Contact</h2>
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
