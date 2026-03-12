import Link from 'next/link';

import Image from 'next/image';

interface LogoHeaderProps {
  logoUrl?: string;
  logoAlt?: string;
}
export default function LogoHeader({ logoUrl, logoAlt }: LogoHeaderProps) {
  const displayLogoUrl = logoUrl || '/logo_pink.jpg';

  return (
    <Link href="/" className="flex-shrink-0 hover:opacity-80 transition-opacity">
      {displayLogoUrl ? (
        <Image
          src={displayLogoUrl}
          alt={logoAlt || 'Logo'}
          width={240}
          height={64}
          className="h-16 w-auto object-contain mix-blend-multiply"
        />
      ) : (
        <span className="font-black text-4xl tracking-tighter text-black uppercase">
          LOGO<span className="text-pink-500">.</span>
        </span>
      )}
    </Link>
  );
}
