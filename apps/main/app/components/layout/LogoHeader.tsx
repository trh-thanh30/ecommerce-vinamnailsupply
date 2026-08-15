import Link from 'next/link';
import Image from 'next/image';

interface LogoHeaderProps {
  logoUrl?: string;
  logoAlt?: string;
}
export default function LogoHeader({ logoUrl, logoAlt }: LogoHeaderProps) {
  const displayLogoUrl = logoUrl || '/logo_pink_160.png';

  return (
    <Link
      href="/"
      className="shrink-0 hover:opacity-80 transition-opacity"
      aria-label="Vietnam Nail Supply UK home"
    >
      {displayLogoUrl ? (
        <Image
          src={displayLogoUrl}
          alt={logoAlt || 'Vietnam Nail Supply UK'}
          width={160}
          height={160}
          className="h-16 w-16 sm:h-20 sm:w-20 object-contain mix-blend-multiply"
        />
      ) : (
        <span className="font-medium text-4xl tracking-tighter text-black uppercase">
          LOGO<span className="text-pink-500">.</span>
        </span>
      )}
    </Link>
  );
}
