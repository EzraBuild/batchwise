"use client";

import Image from "next/image";
import { useState } from "react";
import { cn, initials } from "@/lib/format";

const SIZES = {
  sm: "size-7 rounded-md text-[10px]",
  md: "size-9 rounded-lg text-xs",
  lg: "size-12 rounded-xl text-sm",
  xl: "size-16 rounded-2xl text-lg",
} as const;

const PX = { sm: 28, md: 36, lg: 48, xl: 64 } as const;

export function CompanyLogo({
  src,
  name,
  size = "md",
  className,
}: {
  src: string | null;
  name: string;
  size?: keyof typeof SIZES;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);
  const box = cn(
    "relative shrink-0 overflow-hidden bg-raised shadow-[inset_0_0_0_1px_var(--line)]",
    SIZES[size],
    className,
  );

  if (!src || failed) {
    return (
      <div aria-hidden className={cn(box, "flex items-center justify-center font-semibold text-ink-2")}>
        {initials(name)}
      </div>
    );
  }

  return (
    <div className={box}>
      {/* Logos are tiny thumbnails already; skipping the optimizer avoids 6k transforms. */}
      <Image
        src={src}
        alt=""
        width={PX[size]}
        height={PX[size]}
        unoptimized
        loading="lazy"
        onError={() => setFailed(true)}
        className="size-full object-contain p-[3px]"
      />
    </div>
  );
}
