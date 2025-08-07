
'use client';

import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';

export const AnimatedDonAiLogo = ({ className, size = 96 }: { className?: string, size?: number }) => {
  return (
    <div className={cn('relative', className)} style={{ width: size, height: size }}>
      <motion.svg
        viewBox="0 0 100 100"
        className="absolute inset-0"
        animate={{ rotate: 360 }}
        transition={{ duration: 20, repeat: Infinity, ease: 'linear' }}
      >
        {/* Orbiting particles */}
        <motion.circle
          cx="50"
          cy="50"
          r="4"
          fill="hsl(var(--primary))"
          initial={{ x: -30, y: 0, scale: 0.5 }}
          animate={{ x: [0, 30, 0, -30, 0], y: [30, 0, -30, 0, 30] }}
          transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
        />
        <motion.circle
          cx="50"
          cy="50"
          r="3"
          fill="hsl(var(--accent))"
          initial={{ x: 20, y: -20, scale: 0.8 }}
          animate={{ x: [-20, 20, -20], y: [20, -20, 20] }}
          transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut', delay: 0.5 }}
        />
      </motion.svg>
      <motion.div
        className="absolute inset-[15%] rounded-full bg-primary/20"
        animate={{
          scale: [1, 1.1, 1],
          opacity: [0.5, 0.8, 0.5],
        }}
        transition={{
          duration: 2.5,
          repeat: Infinity,
          ease: 'easeInOut',
        }}
      />
      <motion.div
        className="absolute inset-[25%] rounded-full bg-primary/50 flex items-center justify-center text-primary-foreground font-bold"
        style={{
          boxShadow: '0 0 20px hsl(var(--primary)), inset 0 0 10px hsl(var(--primary))',
          fontSize: `${size / 4.5}px`
        }}
        animate={{
          scale: [1.05, 0.95, 1.05],
        }}
        transition={{
          duration: 2.5,
          repeat: Infinity,
          ease: 'easeInOut',
        }}
      >
        <span className="flex items-center justify-center h-full">DON</span>
      </motion.div>
    </div>
  );
};

    
