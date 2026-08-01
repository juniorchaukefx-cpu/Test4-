import React from "react";
import { cn } from "../lib/utils";

interface BrandedAvatarProps {
  className?: string;
  size?: "sm" | "md" | "lg" | "xl";
}

export const BrandedAvatar: React.FC<BrandedAvatarProps> = ({ className, size = "md" }) => {
  const sizeClasses = {
    sm: "h-5 w-5",
    md: "h-8 w-8",
    lg: "h-12 w-12",
    xl: "h-20 w-20"
  };

  return (
    <div className={cn(
      "rounded-full overflow-hidden border border-brand-red shadow-neon-red bg-black/40 flex-shrink-0",
      sizeClasses[size],
      className
    )}>
      <img 
        src="https://i.ibb.co/pvRKBGLP/IMG-20251116-WA0286.webp" 
        alt="Avatar" 
        className="w-full h-full object-cover"
        referrerPolicy="no-referrer"
      />
    </div>
  );
};
