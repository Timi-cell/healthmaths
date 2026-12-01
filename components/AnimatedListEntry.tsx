"use client";
import { usePooledScrollAnimation } from "@/lib/useScrollAnimation";
import type { HTMLAttributes, ReactNode } from "react";

interface AnimatedListEntryProps {
  children: ReactNode;
  index: number;
  className?: string;
  enabled?: boolean;
  "aria-hidden"?: boolean;
}

export function AnimatedListEntry({
  children,
  index,
  className = "",
  enabled = true,
  "aria-hidden": ariaHidden,
  ...props
}: AnimatedListEntryProps & Omit<HTMLAttributes<HTMLDivElement>, "children">) {
  const [ref, isVisible] = usePooledScrollAnimation<HTMLDivElement>({
    index,
    enabled,
  });

  return (
    <div
      ref={ref}
      className={`${className} ${isVisible ? "list-entry-animate" : "list-entry-hidden"}`}
      aria-hidden={ariaHidden}
      style={{ display: "flex", flexDirection: "column", width: "100%" }}
      {...props}
    >
      {children}
    </div>
  );
}