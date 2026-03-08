'use client';

import React from 'react';

export default function Payment() {
  return (
    <div
      id="wc-square-digital-wallet"
      style={{
        display: 'block',
        position: 'static',
        zoom: 1,
        maxWidth: '400px',
        margin: '0 auto',
      }}
    >
      {/* Apple Pay Button - Hidden as per snippet */}
      <div
        id="apple-pay-button"
        className="apple-pay-button wc-square-wallet-buttons wc-square-wallet-button-with-text wc-square-wallet-button-black"
        lang="en"
        style={{
          display: 'none',
          position: 'static',
          zoom: 1,
          backgroundColor: '#000',
          color: '#fff',
          height: '48px',
          borderRadius: '4px',
          alignItems: 'center',
          justifyContent: 'center',
          cursor: 'pointer',
        }}
      >
        <span className="text">Buy with</span>
        <span
          className="logo"
          style={{
            backgroundImage: 'url(https://upload.wikimedia.org/wikipedia/commons/b/b0/Stripe.svg)',
            backgroundSize: 'contain',
            backgroundRepeat: 'no-repeat',
            width: '40px',
            height: '20px',
            marginLeft: '6px',
            filter: 'brightness(0) invert(1)',
          }}
        ></span>
      </div>
    </div>
  );
}
