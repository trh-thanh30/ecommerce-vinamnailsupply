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
          <div className="flex-1 h-[0.5px] bg-primary-100"></div>
          <div className="flex items-center gap-2 px-4 py-1 border border-primary-100 rounded-full bg-white shadow-xs">
            <Icon className="w-4 h-4 text-primary-400" />
            <h2 className="text-sm md:text-base tracking-[0.2em] text-primary-400 uppercase font-semibold">
              {title}
            </h2>
          </div>
          <div className="flex-1 h-[0.5px] bg-primary-100"></div>
        </div>
      </div>
    </div>
  );
}
