"use client";

import type { ReactNode } from "react";
import { scrollToId } from "@/lib/scroll";

export default function AnchorLink({
  href,
  className,
  children,
}: {
  href: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <a
      href={href}
      className={className}
      onClick={(event) => {
        event.preventDefault();
        scrollToId(href.replace("#", ""));
      }}
    >
      {children}
    </a>
  );
}
