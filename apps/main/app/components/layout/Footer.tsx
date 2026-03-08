export default function Footer() {
  return (
    <footer className="bg-black text-white py-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-12 lg:gap-24">
          {/* ABOUT Section */}
          <div className="flex flex-col">
            <h3 className="text-xl font-bold mb-6 tracking-wider uppercase">ABOUT</h3>
            <div className="space-y-4 text-sm text-zinc-400 leading-relaxed">
              <p>
                Ecommerce Supplies Product Nail is the leading UK distributor of professional nail
                products, bringing you the best brands and latest innovations in the nail industry.
              </p>
            </div>
          </div>

          {/* ENQUIRES Section */}
          <div className="flex flex-col">
            <h3 className="text-xl font-bold mb-6 tracking-wider uppercase">ENQUIRES</h3>
            <ul className="space-y-4 text-sm text-zinc-400">
              <li>
                <a href="#" className="hover:text-white transition-colors">
                  Contact Us
                </a>
              </li>
              <li>
                <a href="#" className="hover:text-white transition-colors">
                  Shipping & Returns
                </a>
              </li>
              <li>
                <a href="#" className="hover:text-white transition-colors">
                  Terms & Conditions
                </a>
              </li>
              <li>
                <a href="#" className="hover:text-white transition-colors">
                  Privacy Policy
                </a>
              </li>
              <li>
                <a href="#" className="hover:text-white transition-colors">
                  FAQs
                </a>
              </li>
            </ul>
          </div>

          {/* SIGNUP FOR NEWSLETTER Section */}
          <div className="flex flex-col">
            <h3 className="text-xl font-bold mb-6 tracking-wider uppercase">
              SIGNUP FOR NEWSLETTER
            </h3>
            <p className="text-sm text-zinc-400 mb-6 leading-relaxed">
              Keep up to date on our new products and latest offers.
            </p>
            <form className="flex flex-col space-y-4 max-w-sm">
              <input
                type="email"
                placeholder="Email Address"
                className="bg-transparent border border-zinc-700 px-4 py-3 focus:outline-none focus:border-white transition-colors text-sm"
                required
              />
              <button
                type="submit"
                className="bg-white text-black py-3 px-8 text-sm font-bold hover:bg-zinc-200 transition-colors uppercase tracking-widest"
              >
                SUBSCRIBE
              </button>
            </form>
          </div>
        </div>
      </div>
    </footer>
  );
}
