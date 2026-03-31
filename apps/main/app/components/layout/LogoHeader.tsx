import Link from 'next/link';
import Image from 'next/image';

interface LogoHeaderProps {
  logoUrl?: string;
  logoAlt?: string;
}
export default function LogoHeader({ logoUrl, logoAlt }: LogoHeaderProps) {
  const displayLogoUrl = logoUrl || '/logo_pink.png';

  return (
    <Link href="/" className="shrink-0 hover:opacity-80 transition-opacity">
      {displayLogoUrl ? (
        <Image
          src={'/logo_pink.png'}
          alt={logoAlt || 'Logo'}
          width={500}
          height={500}
          className="h-16 w-16 sm:h-20 sm:w-20 object-contain mix-blend-multiply"
        />
      ) : (
        <span className="font-black text-4xl tracking-tighter text-black uppercase">
          LOGO<span className="text-pink-500">.</span>
        </span>
      )}
    </Link>
  );
}
