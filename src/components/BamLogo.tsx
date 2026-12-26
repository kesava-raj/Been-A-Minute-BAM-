import { cn } from "@/lib/utils";

interface BamLogoProps {
  variant?: "mark" | "lockup" | "hero";
  size?: number;
  showTagline?: boolean;
  className?: string;
}

/**
 * Been A Minute brand mark — speech bubble clock with live dot.
 * Strictly recolored using the app palette:
 * #38BDF8 (cyan) -> #0067FF (cobalt) -> #1E263B (navy)
 * Bubble: #DCE3EF | Hands: #111522 | Cutout ring: var(--page-bg) | Dot: #38BDF8
 */
export function BamLogoMark({
  size = 44,
  className,
}: {
  size?: number;
  className?: string;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      fill="none"
      aria-label="Been A Minute logo"
      className={cn("shrink-0", className)}
    >
      <defs>
        <linearGradient id="bamLogoGrad" x1="12" y1="8" x2="88" y2="92" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#38BDF8" />
          <stop offset="48%" stopColor="#0067FF" />
          <stop offset="100%" stopColor="#1E263B" />
        </linearGradient>
      </defs>
      <rect x="4" y="4" width="92" height="92" rx="26" fill="url(#bamLogoGrad)" />
      <path
        d="M50 20C33.431 20 20 33.431 20 50C20 58.13 23.235 65.505 28.488 70.908L24.5 84.5L39.32 78.027C42.68 79.298 46.265 80 50 80C66.569 80 80 66.569 80 50C80 33.431 66.569 20 50 20Z"
        fill="#DCE3EF"
      />
      <path
        d="M49 35V50.5L60.5 58"
        stroke="#111522"
        strokeWidth="7.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="77" cy="24" r="14" fill="var(--page-bg)" />
      <circle cx="77" cy="24" r="9" fill="#38BDF8" />
    </svg>
  );
}

export function BamLogo({
  variant = "mark",
  size = 44,
  showTagline = false,
  className,
}: BamLogoProps) {
  if (variant === "mark") {
    return <BamLogoMark size={size} className={className} />;
  }

  if (variant === "hero") {
    return (
      <div className={cn("flex flex-col items-center text-center", className)}>
        <BamLogoMark
          size={size}
          className="mb-3 drop-shadow-[0_14px_28px_rgba(0,103,255,0.35)]"
        />
        <h1 className="font-display text-3xl font-bold leading-none tracking-tight text-ink">
          been a{" "}
          <span className="bg-gradient-to-r from-[#0067FF] via-[#38BDF8] to-[#98A9C4] bg-clip-text text-transparent">
            minute
          </span>
        </h1>
        {showTagline && (
          <p className="mt-1.5 text-xs font-semibold tracking-wide text-cyan-ink">
            Make the plan. Actually meet.
          </p>
        )}
      </div>
    );
  }

  return (
    <div className={cn("inline-flex items-center gap-2.5", className)}>
      <BamLogoMark size={size} />
      <div className="leading-none">
        <span className="font-display text-base font-bold tracking-tight text-ink">
          been a minute
        </span>
        {showTagline && (
          <p className="mt-0.5 text-[10px] font-medium text-cyan-ink">
            Make the plan. Actually meet.
          </p>
        )}
      </div>
    </div>
  );
}
