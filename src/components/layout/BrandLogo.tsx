import Image from "next/image";

/** The round Mother Select logo. `size` is the rendered width and height in px. */
export function BrandLogo({ size = 44, priority = false, className = "" }: { size?: number; priority?: boolean; className?: string }) {
  return (
    <Image
      src="/logo.png"
      alt="Mother Select"
      width={size}
      height={size}
      priority={priority}
      sizes={`${size}px`}
      className={`shrink-0 rounded-full ${className}`}
    />
  );
}
