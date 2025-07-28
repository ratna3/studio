"use client";

import type { FC } from 'react';

interface GlitchTextProps {
  text: string;
  className?: string;
}

export const GlitchText: FC<GlitchTextProps> = ({ text, className }) => {
  return (
    <span className={`relative inline-block glitch-text ${className}`} data-text={text}>
      {text}
    </span>
  );
};
