import React, { useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

interface ToastProps {
  message: string | null;
  onUndo?: () => void;
  duration?: number;
  theme?: 'light' | 'dark';
}

export const Toast: React.FC<ToastProps> = ({
  message,
  onUndo,
  duration = 4000,
  theme = 'dark'
}) => {
  const [isVisible, setIsVisible] = React.useState(false);

  useEffect(() => {
    if (message) {
      setIsVisible(true);
      const timer = setTimeout(() => setIsVisible(false), duration);
      return () => clearTimeout(timer);
    } else {
      setIsVisible(false);
    }
  }, [message, duration]);

  return (
    <AnimatePresence>
      {isVisible && (
        <motion.div
          initial={{ opacity: 0, y: 40, scale: 0.95 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 20, scale: 0.95 }}
          transition={{
            type: "spring",
            stiffness: 400,
            damping: 30
          }}
          className={`fixed bottom-24 left-1/2 -translate-x-1/2 z-[300] flex items-center justify-between min-w-[200px] max-w-[280px] gap-4 px-5 py-3 rounded-2xl
            premium-glass shadow-2xl ${onUndo ? 'border-neural-cyan/30' : ''}`}
        >
          <div className="flex items-center gap-3 overflow-hidden">
            <div className="shrink-0 w-2 h-2 rounded-full bg-neural-cyan animate-pulse shadow-[0_0_10px_rgba(0,255,224,0.5)]" />
            <span className="text-[12px] font-bold tracking-tight whitespace-nowrap overflow-hidden text-ellipsis" style={{ color: 'var(--text-main)' }}>
              {message}
            </span>
          </div>

          {onUndo && (
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={(e) => {
                e.stopPropagation();
                onUndo();
                setIsVisible(false);
              }}
              className="shrink-0 px-3 py-1.5 rounded-xl bg-neural-cyan text-[10px] font-black text-black uppercase tracking-widest transition-all shadow-[0_4px_12px_rgba(0,255,224,0.3)] hover:shadow-[0_4px_20px_rgba(0,255,224,0.5)]"
            >
              Undo
            </motion.button>
          )}

          {/* Visual Progress Timer */}
          <motion.div
            initial={{ width: "100%" }}
            animate={{ width: "0%" }}
            transition={{ duration: duration / 1000, ease: "linear" }}
            className="absolute bottom-0 left-0 h-[2px] bg-neural-cyan opacity-40 rounded-full"
          />
        </motion.div>
      )}
    </AnimatePresence>
  );
};
