
"use client";

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { GlitchText } from '../common/GlitchText';
import { cn } from '@/lib/utils';
import { motion } from 'framer-motion';

export const Header = () => {
  const [scrolled, setScrolled] = useState(false);
  const pathname = usePathname();
  const [isHeaderVisible, setIsHeaderVisible] = useState(true);
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);

  const isEditorPage = 
    pathname.startsWith('/code-don') ||
    pathname.startsWith('/image-don/editor') ||
    pathname.startsWith('/video-don') ||
    pathname.startsWith('/music-don');

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 10);
    };
    
    if (!isEditorPage) {
      window.addEventListener('scroll', handleScroll);
      return () => window.removeEventListener('scroll', handleScroll);
    }
  }, [isEditorPage]);

  useEffect(() => {
    if (!isEditorPage) {
      setIsHeaderVisible(true);
      return;
    }

    const handleMouseMove = (event: MouseEvent) => {
      // Show header if mouse is near the top
      if (event.clientY < 80) {
        setIsHeaderVisible(true);
      }
      
      // Reset the hide timer whenever the mouse moves
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
      
      // Set a new timer to hide the header
      timeoutRef.current = setTimeout(() => {
        setIsHeaderVisible(false);
      }, 4000);
    };

    // Initial timer
    timeoutRef.current = setTimeout(() => {
      setIsHeaderVisible(false);
    }, 4000);

    window.addEventListener('mousemove', handleMouseMove);

    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
      window.removeEventListener('mousemove', handleMouseMove);
    };
  }, [isEditorPage]);


  return (
    <motion.header 
      initial={{ y: 0 }}
      animate={{ y: isHeaderVisible || !isEditorPage ? 0 : -100 }}
      transition={{ duration: 0.5, ease: 'easeInOut' }}
      className={cn(
        "fixed top-0 left-0 right-0 z-50 transition-all duration-300",
        (scrolled || isEditorPage) ? "bg-background/80 backdrop-blur-lg border-b border-primary/20" : "bg-transparent"
      )}
    >
      <div className="container mx-auto px-4 h-20 flex justify-between items-center">
        <Link href="/" className="font-headline text-2xl font-bold text-primary neon-glow-primary">
          <GlitchText text="DON.AI" />
        </Link>
        <nav className="hidden md:flex items-center gap-6">
          <Link href="/#features" className="text-sm hover:text-primary transition-colors duration-300">Features</Link>
          <Link href="/#ide" className="text-sm hover:text-primary transition-colors duration-300">AI IDE</Link>
          <Link href="/image-don" className="text-sm hover:text-primary transition-colors duration-300">Image Don</Link>
          <Link href="/video-don" className="text-sm hover:text-primary transition-colors duration-300">Video Don</Link>
          <Link href="/music-don" className="text-sm hover:text-primary transition-colors duration-300">Music Don</Link>
          <Link href="/about" className="text-sm hover:text-primary transition-colors duration-300">About</Link>
          <Link href="/share-ideas" className="text-sm hover:text-primary transition-colors duration-300">Share Ideas</Link>
        </nav>
        {!isEditorPage && (
          <Link href="/login">
            <Button variant="outline" className="border-accent text-accent hover:bg-accent hover:text-accent-foreground hover:shadow-lg hover:neon-glow-accent transition-all duration-300">
              Login
            </Button>
          </Link>
        )}
      </div>
    </motion.header>
  );
};
