import Link from 'next/link';

export default function ShopNowButton() {
  return (
    <div className="flex justify-center">
      <Link
        href="/shop"
        className="rounded-full border border-primary-200 px-8 py-3.5 text-sm font-medium uppercase tracking-[0.2em] text-primary-400 transition-colors hover:border-primary-400 hover:bg-primary-50 hover:text-primary-500"
      >
        Shop now
      </Link>
    </div>
  );
}
