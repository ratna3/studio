// src/components/common/animations/AnimatedVoiceAssistant.tsx
'use client';
import { motion } from 'framer-motion';

export const AnimatedVoiceAssistant = () => {
  return (
    <div className="aspect-video w-full rounded-md bg-muted/20 p-4 flex items-center justify-center overflow-hidden">
      <div className="relative flex items-center justify-center w-40 h-40">
        <motion.div
          className="absolute w-full h-full rounded-full border border-primary/30"
          animate={{
            scale: [1, 1.3, 1],
            opacity: [0.5, 0, 0.5],
          }}
          transition={{
            duration: 2.5,
            repeat: Infinity,
            ease: 'easeInOut',
          }}
        />
        <motion.div
          className="absolute w-2/3 h-2/3 rounded-full border border-primary/50"
          animate={{
            scale: [1, 1.2, 1],
            opacity: [0.7, 0, 0.7],
          }}
          transition={{
            duration: 2.5,
            repeat: Infinity,
            ease: 'easeInOut',
            delay: 0.5,
          }}
        />
        <motion.div
          className="w-1/2 h-1/2 rounded-full bg-primary/20 flex items-center justify-center"
          style={{
            boxShadow: '0 0 20px hsl(var(--primary)/0.5)',
          }}
          animate={{
            scale: [1, 1.05, 1],
          }}
          transition={{
            duration: 1.5,
            repeat: Infinity,
            ease: 'easeInOut',
          }}
        >
          <motion.svg
            width="32"
            height="32"
            viewBox="0 0 24 24"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            className="text-primary"
          >
            <motion.path
              d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              initial={{ pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{ duration: 1, ease: 'easeInOut' }}
            />
            <motion.path
              d="M19 10v2a7 7 0 0 1-14 0v-2"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              initial={{ pathLength: 0, opacity: 0 }}
              animate={{ pathLength: 1, opacity: 1 }}
              transition={{ duration: 1, delay: 0.5, ease: 'easeInOut' }}
            />
            <motion.line
              x1="12"
              y1="19"
              x2="12"
              y2="23"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              initial={{ y2: 19, opacity: 0 }}
              animate={{ y2: 23, opacity: 1 }}
              transition={{ duration: 0.5, delay: 1, ease: 'easeInOut' }}
            />
          </motion.svg>
        </motion.div>
      </div>
    </div>
  );
};
