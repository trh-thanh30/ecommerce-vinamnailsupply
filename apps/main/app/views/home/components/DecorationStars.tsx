'use client';
import React from 'react';
import { Sparkle } from 'lucide-react';

export default function DecorationStars() {
  return (
    <>
      <Sparkle
        className="absolute top-[15%] left-[5%] text-red-500/40 animate-pulse pointer-events-none"
        size={24}
        strokeWidth={1}
      />
      <Sparkle
        className="absolute top-[25%] left-[45%] text-red-500/30 animate-bounce pointer-events-none delay-300"
        size={16}
        strokeWidth={1}
      />
      <Sparkle
        className="absolute bottom-[40%] right-[10%] text-red-500/40 animate-pulse pointer-events-none delay-700"
        size={32}
        strokeWidth={1}
      />
      <Sparkle
        className="absolute bottom-[20%] left-[35%] text-red-500/20 pointer-events-none"
        size={20}
        strokeWidth={1}
      />
    </>
  );
}
