"use client";

import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { GlitchText } from '../common/GlitchText';
import { cn } from '@/lib/utils';
import { motion } from 'framer-motion';

export const Header = () => {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 10);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  return (
    <motion.header 
      initial={{ y: -100 }}
      animate={{ y: 0 }}
      transition={{ duration: 0.5 }}
      className={cn(
        "fixed top-0 left-0 right-0 z-50 transition-all duration-300",
        scrolled ? "bg-background/80 backdrop-blur-lg border-b border-primary/20" : "bg-transparent"
      )}
    >
      <div className="container mx-auto px-4 h-20 flex justify-between items-center">
        <a href="#hero" className="font-headline text-2xl font-bold text-primary neon-glow-primary">
          <GlitchText text="NEON FORGE" />
        </a>
        <nav className="hidden md:flex items-center gap-6">
          <a href="#features" className="text-sm hover:text-primary transition-colors duration-300">Features</a>
          <a href="#ide" className="text-sm hover:text-primary transition-colors duration-300">AI IDE</a>
        </nav>
        <Button variant="outline" className="border-accent text-accent hover:bg-accent hover:text-accent-foreground hover:shadow-lg hover:neon-glow-accent transition-all duration-300">
          Get Started
        </Button>
      </div>
    </motion.header>
  );
};
