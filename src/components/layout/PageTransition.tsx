"use client";

import { usePathname } from "next/navigation";

export function PageTransition({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  return (
    <div key={pathname} style={{ animation: "page-fade 220ms cubic-bezier(0.2, 0, 0, 1)" }}>
      {children}
    </div>
  );
}
