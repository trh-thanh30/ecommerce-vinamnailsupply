'use client';
import { useEffect, useState } from 'react';
import Header from './Header';
import NavBar from './NavBar';
// import TrustBar from './TrustBar';
import { usePathname } from 'next/navigation';
import type { StorefrontSetting } from '@repo/shared';

export function HeaderWrap({
  initialStorefrontSetting,
}: {
  initialStorefrontSetting?: StorefrontSetting;
}) {
  const [isScrolled, setIsScrolled] = useState(false);
  const pathName = usePathname();

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 0);
    };

    // Initialize state on mount
    handleScroll();

    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  return (
    <div className="sticky top-0 z-50">
      <Header isScrolled={isScrolled} initialStorefrontSetting={initialStorefrontSetting} />
      <NavBar isScrolled={isScrolled} initialStorefrontSetting={initialStorefrontSetting} />
      <div
        className={`overflow-hidden transition-all duration-500 ease-in-out ${
          isScrolled
            ? 'xl:max-h-0 xl:opacity-0 xl:pointer-events-none xl:-translate-y-2.5 max-h-40 opacity-100 translate-y-0'
            : 'max-h-40 opacity-100 translate-y-0'
        }`}
      >
        {pathName === '/login' ||
        pathName === '/register' ||
        pathName === '/forgot-password' ||
        pathName === '/cart' ? null : (
          // <TrustBar />
          <></>
        )}
      </div>
    </div>
  );
}
