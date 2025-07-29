import React from 'react';
import Link from 'next/link';
import { GlitchText } from '@/components/common/GlitchText';

export const Footer = () => {
  return (
    <footer className="w-full py-8 border-t border-primary/20 bg-background/50 backdrop-blur-sm">
      <div className="container mx-auto px-4 text-center text-muted-foreground">
        <p>&copy; {new Date().getFullYear()} <GlitchText text="DON.AI" />. All Rights Reserved.</p>
        <div className="mt-2 text-xs flex justify-center items-center gap-4">
          <span>Crafting the future of digital creation.</span>
          <span className="text-primary/50">|</span>
          <Link href="/license" className="hover:text-primary transition-colors">
            Fair Use License
          </Link>
        </div>
      </div>
    </footer>
  );
};
