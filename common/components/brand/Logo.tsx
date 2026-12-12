import { cn } from "@/common/lib/utils";

export const LogoMark = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 32 32" className={cn("h-8 w-8", className)} aria-hidden>
    <rect width="32" height="32" rx="8" className="fill-primary" />
    <path
      d="M8 21c3-6 5-9 7-9s1 6 3 6 3-4 6-7"
      fill="none"
      stroke="white"
      strokeWidth="2.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

const Logo = ({ className }: { className?: string }) => (
  <span className={cn("flex items-center gap-2 font-semibold tracking-tight", className)}>
    <LogoMark />
    Digiboard
  </span>
);

export default Logo;
