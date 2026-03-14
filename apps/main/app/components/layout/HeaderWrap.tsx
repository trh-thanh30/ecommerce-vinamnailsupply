'use client';
import { useEffect, useState } from 'react';
import Header from './Header';
import NavBar from './NavBar';
// import TrustBar from './TrustBar';
import { usePathname } from 'next/navigation';

export function HeaderWrap() {
  const [isScrolled, setIsScrolled] = useState(false);
  const pathName = usePathname();

  console.log(pathName);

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
      <Header isScrolled={isScrolled} />
      <NavBar isScrolled={isScrolled} showIcons={true} />
      <div
        className={`overflow-hidden transition-all duration-500 ease-in-out ${
          isScrolled
            ? 'max-h-0 opacity-0 pointer-events-none translate-y-[-10px]'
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
