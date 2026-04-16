import React, { useState, useEffect, useCallback } from 'react';
import { motion, useAnimation, useMotionValue, useSpring } from 'framer-motion';

interface GEngineBallProps {
  onClick: () => void;
  isExpanded: boolean;
  isTyping: boolean;
}

export const GEngineBall: React.FC<GEngineBallProps> = ({ onClick, isExpanded, isTyping }) => {
  const eyeControls = useAnimation();

  // Random eye movement logic with proper cleanup
  useEffect(() => {
    let isActive = true;
    const moveEyes = async () => {
      while (isActive) {
        try {
          await eyeControls.start({
            x: Math.random() * 12 - 6,
            y: Math.random() * 8 - 4,
            transition: { duration: 0.8 + Math.random() * 1.5, ease: "easeInOut" }
          });
          if (isActive) {
            await new Promise(resolve => setTimeout(resolve, 500 + Math.random() * 1000));
          }
        } catch (e) {
          // Animation cancelled on unmount
          break;
        }
      }
    };
    moveEyes();
    return () => {
      isActive = false;
      eyeControls.stop();
    };
  }, [eyeControls]);

  // Physics for Liquid Sloshing
  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(12); // Initial Gravity Offset
  
  const springConfig = { damping: 12, stiffness: 100, mass: 1.5 };
  const liquidX = useSpring(mouseX, springConfig);
  const liquidY = useSpring(mouseY, springConfig);

  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    if (e.button !== 0) return;
    
    let lastX = e.screenX;
    let lastY = e.screenY;
    
    window.electronAPI.startDrag({ x: e.screenX, y: e.screenY });

    const handleMouseMove = (mvEvent: MouseEvent) => {
      const deltaX = mvEvent.screenX - lastX;
      const deltaY = mvEvent.screenY - lastY;
      
      // Higher multiplier = more sensitive sloshing
      // We push the liquid in the OPPOSITE direction of movement (inertia)
      mouseX.set(Math.max(-20, Math.min(20, -deltaX * 1.5)));
      mouseY.set(Math.max(-15, Math.min(30, 12 - deltaY * 1.5)));
      
      lastX = mvEvent.screenX;
      lastY = mvEvent.screenY;
    };

    const handleMouseUp = (upEvent: MouseEvent) => {
      window.electronAPI.stopDrag();
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
      
      // Return to resting position (gravity)
      mouseX.set(0);
      mouseY.set(12);

      const dist = Math.hypot(upEvent.screenX - e.screenX, upEvent.screenY - e.screenY);
      if (dist < 5) onClick();
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
  }, [onClick, mouseX, mouseY]);

  return (
    <motion.div
      onMouseDown={handleMouseDown}
      onMouseEnter={() => (window as any).electronAPI.setIgnoreMouse(false)}
      onMouseLeave={() => (window as any).electronAPI.setIgnoreMouse(true)}
      initial={{ opacity: 0, scale: 0.5 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.8 }}
      transition={{
        type: "spring",
        damping: 25,
        stiffness: 140,
        mass: 1,
        exit: { type: "tween", ease: "easeOut", duration: 0.2 }
      }}
      className="w-[120px] h-[120px] cursor-pointer relative z-50 flex items-center justify-center select-none"
      aria-label="GEngine Assistant"
    >
      {/* SVG Filter Definition - Expanded Area */}
      <svg className="hidden">
        <defs>
          <filter id="goo" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur in="SourceGraphic" stdDeviation="4" result="blur" />
            <feColorMatrix in="blur" mode="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 18 -7" result="goo" />
            <feBlend in="SourceGraphic" in2="goo" />
          </filter>
        </defs>
      </svg>

      <motion.div
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        className={`glass-sphere w-16 h-16 flex items-center justify-center relative ${isTyping ? 'animate-thinking' : 'animate-breathe'}`}
      >
        {/* Mercury Liquid Core - Reactive Particles */}
        <motion.div 
          layoutId="gengine-core"
          className="goo-container flex items-center justify-center pointer-events-none"
        >
          <motion.div
            style={{ x: liquidX, y: liquidY }}
            animate={isTyping ? {
              scale: [1, 1.2, 0.9, 1],
              rotate: [0, 90, 180, 0]
            } : {
              // Subtle internal vibration
              x: [0, 2, -2, 0],
              y: [0, -2, 2, 0]
            }}
            transition={isTyping ? { duration: 2, repeat: Infinity } : { duration: 4, repeat: Infinity }}
            className="liquid-blob w-10 h-10 absolute"
          />
          <motion.div
            style={{
              x: useSpring(useMotionValue(0), springConfig),
              y: useSpring(useMotionValue(0), springConfig)
            }}
            animate={{
              x: [0, -8, 8, 0],
              y: [0, 5, -5, 0],
              scale: isTyping ? [1, 0.8, 1.3, 1] : 1
            }}
            transition={{ duration: isTyping ? 1.5 : 5, repeat: Infinity }}
            className="liquid-blob w-8 h-8 absolute opacity-80"
          />
          <motion.div
            animate={{
              x: [0, 4, -4, 0],
              y: [0, -4, 8, 0],
              scale: isTyping ? [1, 1.1, 0.7, 1] : 1
            }}
            transition={{ duration: isTyping ? 3 : 7, repeat: Infinity }}
            className="liquid-blob w-9 h-9 absolute opacity-60"
          />

          {/* Active Ripple - Only when shaking/moving */}
          <motion.div
            style={{
              scale: useSpring(useMotionValue(1), { damping: 5, stiffness: 50 }),
              opacity: isTyping ? 0.4 : 0
            }}
            className="w-12 h-12 rounded-full border border-white/20 absolute"
          />

          {/* Shared Sentient Eyes */}
          <div className="relative z-20 flex gap-2.5 opacity-80">
            <motion.div 
               layoutId="gengine-eyes"
               className="w-1.5 h-1.5 bg-white rounded-full shadow-[0_0_8px_rgba(255,255,255,0.9)]" 
            />
            <motion.div 
               layoutId="gengine-eyes-2"
               className="w-1.5 h-1.5 bg-white rounded-full shadow-[0_0_8px_rgba(255,255,255,0.9)]" 
            />
          </div>
        </motion.div>

        {/* Surface Reflections */}
        <div className="absolute inset-0 rounded-full border-t border-white/30 pointer-events-none" />
        <div className="absolute inset-x-2 top-2 h-1/3 bg-gradient-to-b from-white/10 to-transparent rounded-t-full pointer-events-none" />
      </motion.div>
    </motion.div>
  );
};
