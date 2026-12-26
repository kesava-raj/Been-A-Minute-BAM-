import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface MobileShellProps {
  children: ReactNode;
  className?: string;
  aurora?: boolean;
}

export function MobileShell({ children, className, aurora = true }: MobileShellProps) {
  return (
    <div className="relative min-h-dvh w-full overflow-x-hidden bg-page text-ink transition-colors duration-300">
      {aurora && (
        <div aria-hidden className="pointer-events-none fixed inset-0 overflow-hidden">
          <div
            className="animate-aurora-slow absolute -left-24 -top-28 h-[420px] w-[520px] rounded-full opacity-55 blur-[110px]"
            style={{
              background: "radial-gradient(circle, var(--aurora-a) 0%, transparent 72%)",
            }}
          />
          <div
            className="animate-aurora-rev absolute -right-28 top-1/4 h-[460px] w-[460px] rounded-full opacity-50 blur-[120px]"
            style={{
              background: "radial-gradient(circle, var(--aurora-b) 0%, transparent 74%)",
            }}
          />
          <div
            className="animate-aurora-slow absolute -bottom-32 left-1/3 h-[380px] w-[500px] rounded-full opacity-45 blur-[120px]"
            style={{
              background: "radial-gradient(circle, var(--aurora-c) 0%, transparent 75%)",
            }}
          />
        </div>
      )}

      <div
        className={cn(
          "relative mx-auto flex min-h-dvh w-full max-w-[440px] flex-col sm:border-x sm:border-[var(--border-subtle)] sm:bg-page/45 sm:backdrop-blur-[2px]",
          className,
        )}
      >
        {children}
      </div>
    </div>
  );
}
