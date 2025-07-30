"use client";

import { motion } from 'framer-motion';
import { ChevronDown } from 'lucide-react';
import { GlitchText } from '../common/GlitchText';

export const HeroSection = () => {
  return (
    <section id="hero" className="relative flex flex-col items-center justify-center text-center overflow-hidden animated-gradient-bg">
      <div className="absolute inset-0 bg-grid-primary/5"></div>
      <div className="absolute inset-0 bg-gradient-to-b from-transparent to-background"></div>
      
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 1 }}
        className="z-10 container mx-auto px-4"
      >
        <h1 className="font-headline text-5xl md:text-7xl lg:text-8xl font-bold uppercase tracking-wider text-primary neon-glow-primary">
          <GlitchText text="DON.AI" />
        </h1>
        <p className="mt-6 text-xl md:text-2xl text-muted-foreground max-w-3xl mx-auto text-balance">
          The Ultimate AI-Powered Creative Suite for Visionaries, Developers, and Digital Pioneers.
        </p>
        <motion.a
          href="#features"
          className="absolute bottom-10 left-1/2 -translate-x-1/2 flex flex-col items-center text-primary/70 hover:text-primary transition-colors"
          animate={{ y: [0, 10, 0] }}
          transition={{ duration: 1.5, repeat: Infinity, ease: "easeInOut" }}
        >
          <span className="text-sm">Scroll</span>
          <ChevronDown size={24} />
        </motion.a>
      </motion.div>
      <style jsx>{`
        .bg-grid-primary\\/5 {
          background-image:
            linear-gradient(to right, hsl(var(--primary) / 0.05) 1px, transparent 1px),
            linear-gradient(to bottom, hsl(var(--primary) / 0.05) 1px, transparent 1px);
          background-size: 4rem 4rem;
        }
      `}</style>
    </section>
  );
};
