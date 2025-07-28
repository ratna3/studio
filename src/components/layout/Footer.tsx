import React from 'react';
import { GlitchText } from '@/components/common/GlitchText';

export const Footer = () => {
  return (
    <footer className="w-full py-8 border-t border-primary/20 bg-background/50 backdrop-blur-sm">
      <div className="container mx-auto px-4 text-center text-muted-foreground">
        <p>&copy; {new Date().getFullYear()} <GlitchText text="Neon Forge" />. All Rights Reserved.</p>
        <p className="mt-2 text-xs">Crafting the future of digital creation.</p>
      </div>
    </footer>
  );
};
