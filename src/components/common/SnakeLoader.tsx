// src/components/common/SnakeLoader.tsx
import { cn } from "@/lib/utils";

interface SnakeLoaderProps {
  className?: string;
}

export const SnakeLoader = ({ className }: SnakeLoaderProps) => {
  return (
    <div className={cn("inline-block animate-spin-slow", className)}>
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 24 24"
        width="24"
        height="24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M12 4a8 8 0 1 1-7.85 9.31" stroke="hsl(var(--primary))" />
        <path d="M4.15 13.31L4 18l4.69-0.15" stroke="hsl(var(--primary))" />
        <path d="M12 4V2" stroke="hsl(var(--primary))" />
        <path d="M10 2h4" stroke="hsl(var(--primary))" />
        <circle cx="12" cy="4" r="0.5" fill="hsl(var(--primary))" />
      </svg>
    </div>
  );
};
