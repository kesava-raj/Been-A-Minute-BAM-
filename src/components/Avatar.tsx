"use client";

import { AVATAR_THEMES } from "@/lib/avatars";
import type { AvatarTheme } from "@/lib/types";
import { cn, getInitials } from "@/lib/utils";

interface AvatarProps {
  name: string;
  theme: AvatarTheme;
  size?: "xs" | "sm" | "md" | "lg" | "xl";
  ring?: boolean;
  liveDot?: boolean;
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<AvatarProps["size"]>, string> = {
  xs: "h-6 w-6 text-[10px]",
  sm: "h-8 w-8 text-xs",
  md: "h-10 w-10 text-sm",
  lg: "h-12 w-12 text-base",
  xl: "h-16 w-16 text-xl",
};

export function Avatar({
  name,
  theme,
  size = "md",
  ring = false,
  liveDot = false,
  className,
}: AvatarProps) {
  const palette = AVATAR_THEMES[theme] ?? AVATAR_THEMES["coral-violet"];
  return (
    <div className={cn("relative shrink-0", className)}>
      <div
        className={cn(
          "flex items-center justify-center rounded-full font-display font-bold tracking-tight select-none shadow-md shadow-black/20",
          palette.className,
          SIZE_CLASSES[size],
          ring && "ring-2 ring-page",
        )}
        aria-label={name}
        title={name}
      >
        {getInitials(name)}
      </div>
      {liveDot && (
        <span
          className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-page bg-[#38BDF8] shadow-[0_0_8px_#38BDF8]"
          title="Sharing live location"
        />
      )}
    </div>
  );
}

interface AvatarStackProps {
  members: Array<{
    userId: string;
    name: string;
    avatarTheme: AvatarTheme;
    isSharingLocation?: boolean;
  }>;
  max?: number;
}

export function AvatarStack({ members, max = 4 }: AvatarStackProps) {
  const shown = members.slice(0, max);
  const extra = members.length - shown.length;

  return (
    <div className="flex items-center -space-x-2.5">
      {shown.map((m) => (
        <Avatar
          key={m.userId}
          name={m.name}
          theme={m.avatarTheme}
          size="sm"
          ring
          liveDot={m.isSharingLocation}
        />
      ))}
      {extra > 0 && (
        <div className="flex h-8 w-8 items-center justify-center rounded-full bg-elevated text-xs font-semibold text-ink ring-2 ring-page">
          +{extra}
        </div>
      )}
    </div>
  );
}
