import React from 'react';
import Footer from '../components/layout/Footer';
import { HeaderWrap } from '../components/layout/HeaderWrap';

export default function ShopLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <HeaderWrap />
      <main className="grow">{children}</main>
      <Footer />
    </>
  );
}
