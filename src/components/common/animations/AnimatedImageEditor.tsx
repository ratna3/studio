'use client';
import { motion } from 'framer-motion';

export const AnimatedImageEditor = () => {
  return (
    <div className="aspect-video w-full rounded-md bg-muted/20 p-4 flex items-center justify-center overflow-hidden">
      <div className="w-2/3 h-2/3 flex gap-4">
        <div className="w-2/3 h-full rounded bg-card relative overflow-hidden">
           <motion.div 
            className="absolute inset-0 bg-gradient-to-r from-cyan-500 to-blue-500"
            style={{ filter: 'grayscale(1) brightness(0.8)' }}
            animate={{
              filter: ['grayscale(1) brightness(0.8)', 'grayscale(0) brightness(1.2)', 'grayscale(1) brightness(0.8)'],
            }}
            transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut' }}
           />
           <div className="absolute top-2 left-2 w-10 h-6 rounded bg-background/50" />
           <div className="absolute bottom-2 right-2 w-14 h-5 rounded bg-background/50" />
        </div>
        <div className="w-1/3 h-full flex flex-col gap-3">
          <div className="h-1/4 rounded-sm bg-card p-2 space-y-2">
            <div className="w-full h-2 rounded-full bg-muted" />
            <div className="w-2/3 h-2 rounded-full bg-muted" />
          </div>
          <div className="h-1/2 rounded-sm bg-card p-2 space-y-2">
             <motion.div animate={{ y: [0, 8, 0]}} transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }} className="w-full h-2 rounded-full bg-primary/50" />
             <motion.div animate={{ y: [0, -5, 0]}} transition={{ duration: 2.5, repeat: Infinity, ease: 'easeInOut' }} className="w-full h-2 rounded-full bg-accent/50" />
             <div className="w-full h-2 rounded-full bg-muted" />
             <div className="w-full h-2 rounded-full bg-muted" />
          </div>
          <div className="h-1/4 rounded-sm bg-card" />
        </div>
      </div>
    </div>
  );
};
