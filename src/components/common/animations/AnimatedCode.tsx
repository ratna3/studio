'use client';
import { motion } from 'framer-motion';

const codeLine = (text: string, indent: number, delay: number) => ({
  text,
  indent,
  delay,
});

const codeLines = [
  codeLine(`import { Don } from 'don-ai';`, 0, 0.5),
  codeLine(``, 0, 0.6),
  codeLine(`const creativeSuite = new Don({`, 0, 0.7),
  codeLine(`apiKey: process.env.DON_AI_KEY,`, 1, 0.9),
  codeLine(`modules: [`, 1, 1.1),
  codeLine(`'ImageDon',`, 2, 1.3),
  codeLine(`'VideoDon',`, 2, 1.5),
  codeLine(`'MusicDon',`, 2, 1.7),
  codeLine(`],`, 1, 1.9),
  codeLine(`});`, 0, 2.1),
  codeLine(``, 0, 2.2),
  codeLine(`creativeSuite.start();`, 0, 2.4),
];

export const AnimatedCode = () => {
  return (
    <div className="aspect-video w-full rounded-md bg-[#0D1117] p-4 font-code text-sm text-[#C9D1D9] overflow-hidden">
      {codeLines.map((line, i) => (
        <motion.div
          key={i}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: line.delay }}
          style={{ paddingLeft: `${line.indent * 1.5}rem` }}
          className="whitespace-pre"
        >
          {line.text.split('').map((char, j) => {
            let color = '#C9D1D9'; // Default color
            if (['import', 'const', 'new', 'from'].some(keyword => line.text.includes(keyword))) color = '#C586C0';
            if (["'don-ai'", 'process.env.DON_AI_KEY'].some(str => line.text.includes(str))) color = '#CE9178';
            if (['Don', 'ImageDon', 'VideoDon', 'MusicDon'].some(cls => line.text.includes(cls))) color = '#4EC9B0';
             if (['creativeSuite', 'apiKey', 'modules', 'start'].some(prop => line.text.includes(prop))) color = '#9CDCFE';
            if (['{', '}', '(', ')', '[', ']', ':', ','].some(p => char === p)) color = '#D4D4D4';
            
            return <span key={j} style={{ color }}>{char}</span>;
          })}
        </motion.div>
      ))}
    </div>
  );
};
