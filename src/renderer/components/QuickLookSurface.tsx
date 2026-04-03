import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Copy, Check } from 'lucide-react';
import { MarkdownRenderer } from './MarkdownRenderer';

interface QuickLookSurfaceProps {
  isOpen: boolean;
  onClose: () => void;
  content: string;
}

export const QuickLookSurface: React.FC<QuickLookSurfaceProps> = ({ isOpen, onClose, content }) => {
  const [copied, setCopied] = React.useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          layoutId="quick-look-surface"
          initial={{ opacity: 0, x: -100, scale: 0.9 }}
          animate={{ opacity: 1, x: 0, scale: 1 }}
          exit={{ opacity: 0, x: -100, scale: 0.9 }}
          transition={{ type: "spring", damping: 25, stiffness: 140 }}
          className="fixed left-4 top-4 bottom-4 w-[480px] bg-white/20 backdrop-blur-3xl rounded-[24px] z-[100] flex flex-col overflow-hidden shadow-2xl border border-white/20"
        >
          {/* Header */}
          <div className="flex items-center justify-between p-6 border-b border-white/10 bg-white/[0.02]">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-full bg-blue-500/20 flex items-center justify-center border border-blue-500/30">
                <div className="w-2.5 h-2.5 bg-blue-400 rounded-full animate-pulse" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-white/90 tracking-tight">Quick Look</h2>
                <p className="text-[10px] text-white/40 font-medium">Immersive Reading Mode</p>
              </div>
            </div>
            
            <div className="flex items-center gap-2">
              <button 
                onClick={handleCopy}
                className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/5 hover:bg-white/10 border border-white/5 text-[11px] text-white/60 hover:text-white transition-all cursor-pointer"
              >
                {copied ? <Check size={14} className="text-green-400" /> : <Copy size={14} />}
                {copied ? 'Copied' : 'Copy Text'}
              </button>
              
              <button 
                onClick={onClose}
                className="p-2 rounded-full hover:bg-white/10 text-white/40 hover:text-white transition-all cursor-pointer"
              >
                <X size={20} />
              </button>
            </div>
          </div>

          {/* Content Area */}
          <div className="flex-1 overflow-y-auto p-8 scrollbar-hide">
            <MarkdownRenderer content={content} className="text-[13px] text-white" />
          </div>

          {/* Footer Decoration */}
          <div className="p-4 bg-gradient-to-t from-white/[0.03] to-transparent text-center border-t border-white/5">
            <span className="text-[9px] uppercase tracking-[0.2em] text-white/20 font-bold">Neural Engine Optimized</span>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
