'use client';

export default function ListLayOut({ children }: { children: React.ReactNode }) {
  return <div className="flex flex-col gap-6 h-[calc(100vh-7rem)] overflow-hidden">{children}</div>;
}
