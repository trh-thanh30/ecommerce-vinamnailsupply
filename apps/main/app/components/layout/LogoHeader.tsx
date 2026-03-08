import Link from 'next/link';

interface LogoHeaderProps {
  logoUrl?: string;
  logoAlt?: string;
}
export default function LogoHeader({ logoUrl, logoAlt }: LogoHeaderProps) {
  return (
    <Link href="/" className="flex-shrink-0 hover:opacity-80 transition-opacity">
      {logoUrl ? (
        <img src={logoUrl} alt={logoAlt} className="h-8 w-auto" />
      ) : (
        <span className="font-black text-2xl tracking-tighter text-black uppercase">
          LOGO<span className="text-pink-500">.</span>
        </span>
      )}
    </Link>
  );
}
