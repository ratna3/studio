'use client';
import { motion } from 'framer-motion';

const Clip = ({ width, left, color, delay = 0 }: { width: number, left: number, color: string, delay?: number }) => (
    <motion.div 
        className="absolute h-4 rounded-sm"
        style={{ backgroundColor: color }}
        initial={{ y: 20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ delay, duration: 0.5 }}
        style={{
            width: `${width}%`,
            left: `${left}%`,
            backgroundColor: color
        }}
    />
);

export const AnimatedVideoEditor = () => {
  return (
    <div className="aspect-video w-full rounded-md bg-muted/20 p-4 flex flex-col justify-center overflow-hidden">
        <div className="w-full h-1/2 rounded bg-card mb-4 flex items-center justify-center relative">
            <motion.div 
                className="w-1/2 h-1/2 bg-primary/80 rounded"
                animate={{ scale: [1, 1.1, 1], rotate: [0, -5, 0]}}
                transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
            />
        </div>
        <div className="w-full h-1/3 rounded bg-card p-2 space-y-2 relative">
            <motion.div 
                className="absolute top-0 bottom-0 w-0.5 bg-accent z-10"
                animate={{ left: ['0%', '100%']}}
                transition={{ duration: 8, repeat: Infinity, ease: 'linear' }}
            />
            {/* Video Tracks */}
            <div className="h-6 relative"><Clip width={30} left={5} color="hsl(var(--primary))" delay={0.2} /><Clip width={40} left={45} color="hsl(var(--primary))" delay={0.4} /></div>
            <div className="h-6 relative"><Clip width={20} left={25} color="hsl(var(--primary))" delay={0.6} /></div>
             {/* Audio Tracks */}
            <div className="h-6 relative"><Clip width={50} left={0} color="hsl(var(--secondary))" delay={0.8} /><Clip width={30} left={60} color="hsl(var(--secondary))" delay={1} /></div>
        </div>
    </div>
  );
};
