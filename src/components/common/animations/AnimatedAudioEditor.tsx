'use client';
import { motion } from 'framer-motion';

const bars = Array.from({ length: 15 });

export const AnimatedAudioEditor = () => {
  return (
    <div className="aspect-video w-full rounded-md bg-muted/20 p-4 flex items-center justify-center overflow-hidden">
      <div className="w-2/3 h-1/2 flex items-center justify-center gap-1">
        {bars.map((_, i) => (
          <motion.div
            key={i}
            className="w-2 rounded-full bg-primary"
            animate={{
              height: ['20%', '80%', '30%', '90%', '20%'],
            }}
            transition={{
              duration: 2,
              ease: 'easeInOut',
              delay: i * 0.1,
              repeat: Infinity,
            }}
          />
        ))}
         {bars.map((_, i) => (
          <motion.div
            key={i+15}
            className="w-2 rounded-full bg-accent"
            animate={{
              height: ['70%', '30%', '80%', '20%', '70%'],
            }}
            transition={{
              duration: 2.5,
              ease: 'easeInOut',
              delay: i * 0.08,
              repeat: Infinity,
            }}
          />
        ))}
      </div>
    </div>
  );
};
