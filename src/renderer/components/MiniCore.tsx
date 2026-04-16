import React from 'react';
import { motion } from 'framer-motion';

interface MiniCoreProps {
  size?: number;
  isThinking?: boolean;
}

export const MiniCore: React.FC<MiniCoreProps> = ({ size = 32, isThinking = false }) => {
  return (
    <div 
      className="relative flex items-center justify-center select-none"
      style={{ width: size, height: size }}
    >
      {/* SVG Filter Definition local to this component instance */}
      <svg className="absolute w-0 h-0 invisible">
        <defs>
          <filter id="mini-goo" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur in="SourceGraphic" stdDeviation="2.5" result="blur" />
            <feColorMatrix in="blur" mode="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 18 -7" result="goo" />
          </filter>
        </defs>
      </svg>

      {/* Glass Container */}
      <div className="absolute inset-0 rounded-full border border-white/20 bg-white/5 backdrop-blur-md shadow-[inset_0_0_10px_rgba(255,255,255,0.1)] overflow-hidden" />
      
      {/* Liquid Core */}
      <motion.div 
        layoutId="gengine-core"
        style={{ filter: "url(#mini-goo)" }} 
        className="absolute inset-0 flex items-center justify-center scale-90"
      >
        <motion.div
            animate={{
              x: isThinking ? [0, 4, -4, 0] : [0, 2, -2, 0],
              y: isThinking ? [0, -4, 4, 0] : [0, -2, 2, 0],
              scale: isThinking ? [1, 1.3, 0.8, 1] : [1, 1.1, 1]
            }}
            transition={{ duration: isThinking ? 1.5 : 4, repeat: Infinity, ease: "easeInOut" }}
            className="w-1/2 h-1/2 rounded-full absolute bg-gradient-to-tr from-[#7D2AE8] to-[#18A0FB] opacity-90"
        />
        <motion.div
            animate={{
              x: isThinking ? [0, -3, 3, 0] : [0, -1, 1, 0],
              y: isThinking ? [0, 3, -3, 0] : [0, 1, -1, 0],
              scale: isThinking ? [1, 0.7, 1.4, 1] : [1, 1.05, 1]
            }}
            transition={{ duration: isThinking ? 1.2 : 5, repeat: Infinity, ease: "easeInOut" }}
            className="w-[45%] h-[45%] rounded-full absolute bg-gradient-to-bl from-[#00FFE0] to-[#18A0FB] opacity-80"
        />
        
        {/* Shared Eyes within the Core */}
        <div className="relative z-10 flex gap-0.5 opacity-100">
            <motion.div 
                layoutId="gengine-eyes"
                animate={isThinking ? { scaleY: [1, 0.1, 1] } : {}}
                transition={{ repeat: Infinity, duration: 3, delay: Math.random() }}
                className="w-1 h-1 bg-white rounded-full shadow-[0_0_4px_white]" 
            />
            <motion.div 
                layoutId="gengine-eyes-2"
                animate={isThinking ? { scaleY: [1, 0.1, 1] } : {}}
                transition={{ repeat: Infinity, duration: 3, delay: Math.random() }}
                className="w-1 h-1 bg-white rounded-full shadow-[0_0_4px_white]" 
            />
        </div>
      </motion.div>

      {/* Shine */}
      <div className="absolute inset-0 rounded-full bg-gradient-to-br from-white/10 to-transparent pointer-events-none" />
    </div>
  );
};
