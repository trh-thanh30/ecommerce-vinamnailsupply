import { LucideIcon } from 'lucide-react';

interface SectionDividerProps {
  title: string;
  icon: LucideIcon;
}

export default function SectionDivider({ title, icon: Icon }: SectionDividerProps) {
  return (
    <div className="w-full my-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-4">
          <div className="flex-1 h-[0.5px] bg-[#eaddcf]"></div>
          <div className="flex items-center gap-2 px-4 py-1 border border-[#eaddcf] rounded-full bg-white shadow-sm font-black">
            <Icon className="w-4 h-4 text-primary-pink" />
            <h2 className="text-sm md:text-base tracking-[0.2em] text-primary-pink uppercase">
              {title}
            </h2>
          </div>
          <div className="flex-1 h-[0.5px] bg-[#eaddcf]"></div>
        </div>
      </div>
    </div>
  );
}
