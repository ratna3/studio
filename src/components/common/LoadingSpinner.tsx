// src/components/common/LoadingSpinner.tsx
'use client';
import { PuffLoader } from "react-spinners";
import { cn } from "@/lib/utils";

interface LoadingSpinnerProps {
  className?: string;
  size?: number;
}

export const LoadingSpinner = ({ className, size = 40 }: LoadingSpinnerProps) => {
  return (
    <div className={cn("inline-block", className)}>
      <PuffLoader size={size} color="hsl(var(--primary))" />
    </div>
  );
};
