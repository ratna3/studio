
"use client";

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { GlitchText } from '../common/GlitchText';
import { cn } from '@/lib/utils';
import { motion } from 'framer-motion';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/use-toast';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { LogOut, User as UserIcon } from 'lucide-react';

export const Header = () => {
  const [scrolled, setScrolled] = useState(false);
  const pathname = usePathname();
  const [isHeaderVisible, setIsHeaderVisible] = useState(true);
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);

  const { user, signOut } = useAuth();
  const { toast } = useToast();

  const handleSignOut = async () => {
    await signOut();
    toast({
      title: "Signed Out",
      description: "You have been successfully signed out.",
    });
  }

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
    // Always show header on non-editor pages
    if (!isEditorPage) {
      setIsHeaderVisible(true);
      return;
    }

    // Special handling for assistant page
    if (pathname.startsWith('/don-ai-assistant')) {
        setIsHeaderVisible(true);
        return;
    }

    const handleMouseMove = (event: MouseEvent) => {
      if (event.clientY < 80) { // If mouse is in the top 80px
        setIsHeaderVisible(true);
        if (timeoutRef.current) {
          clearTimeout(timeoutRef.current);
        }
        // Set a timeout to hide the header again if the mouse leaves
        timeoutRef.current = setTimeout(() => {
           setIsHeaderVisible(false);
        }, 3000); // Hide after 3 seconds of inactivity in the top area
      }
    };
    
    const handleMouseLeave = () => {
       if (timeoutRef.current) {
          clearTimeout(timeoutRef.current);
        }
        timeoutRef.current = setTimeout(() => {
            setIsHeaderVisible(false);
        }, 500);
    }

    window.addEventListener('mousemove', handleMouseMove);
    document.documentElement.addEventListener('mouseleave', handleMouseLeave);


    // Initial hide timer
    timeoutRef.current = setTimeout(() => {
      setIsHeaderVisible(false);
    }, 4000);

    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
      window.removeEventListener('mousemove', handleMouseMove);
      document.documentElement.removeEventListener('mouseleave', handleMouseLeave);
    };
  }, [isEditorPage, pathname]);


  return (
    <motion.header 
      initial={{ y: 0 }}
      animate={{ y: isHeaderVisible ? 0 : -100 }}
      transition={{ duration: 0.5, ease: 'easeInOut' }}
      className={cn(
        "fixed top-0 left-0 right-0 z-50 transition-all duration-300",
        (scrolled || isEditorPage || pathname.startsWith('/don-ai-assistant')) ? "bg-background/80 backdrop-blur-lg border-b border-primary/20" : "bg-transparent"
      )}
    >
      <div className="container mx-auto px-4 h-20 flex justify-between items-center">
        <Link href="/" className="font-headline text-2xl font-bold text-primary neon-glow-primary">
          <GlitchText text="DON.AI" />
        </Link>
        <nav className="hidden md:flex items-center gap-6">
          <Link href="/#features" className="text-sm hover:text-primary transition-colors duration-300">Features</Link>
          <Link href="/don-ai-assistant" className="text-sm hover:text-primary transition-colors duration-300">Assistant</Link>
          <Link href="/#ide" className="text-sm hover:text-primary transition-colors duration-300">AI IDE</Link>
          <Link href="/image-don" className="text-sm hover:text-primary transition-colors duration-300">Image Don</Link>
          <Link href="/video-don" className="text-sm hover:text-primary transition-colors duration-300">Video Don</Link>
          <Link href="/music-don" className="text-sm hover:text-primary transition-colors duration-300">Music Don</Link>
          <Link href="/about" className="text-sm hover:text-primary transition-colors duration-300">About</Link>
          <Link href="/share-ideas" className="text-sm hover:text-primary transition-colors duration-300">Share Ideas</Link>
        </nav>
        {user ? (
           <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" className="relative h-10 w-10 rounded-full">
                <Avatar>
                  <AvatarImage src={user.photoURL ?? undefined} alt={user.displayName ?? 'User'} />
                  <AvatarFallback>{user.displayName?.charAt(0).toUpperCase()}</AvatarFallback>
                </Avatar>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent className="w-56" align="end" forceMount>
              <DropdownMenuLabel className="font-normal">
                <div className="flex flex-col space-y-1">
                  <p className="text-sm font-medium leading-none">{user.displayName}</p>
                  <p className="text-xs leading-none text-muted-foreground">{user.email}</p>
                </div>
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem disabled>
                <UserIcon className="mr-2" />
                Profile
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={handleSignOut}>
                <LogOut className="mr-2" />
                Sign Out
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        ) : (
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
