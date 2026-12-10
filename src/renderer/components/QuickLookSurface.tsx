import React, { useMemo, useState, Suspense, lazy } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Copy, Check, FileText, Download, Hash, Clock, FileCode } from 'lucide-react';
// Lazy: keeps react-markdown + KaTeX + syntax highlighting out of the main bundle.
const MarkdownRenderer = lazy(() => import('./MarkdownRenderer').then(m => ({ default: m.MarkdownRenderer })));

interface QuickLookSurfaceProps {
  isOpen: boolean;
  onClose: () => void;
  content: string;
  theme: 'light' | 'dark';
}

export const QuickLookSurface: React.FC<QuickLookSurfaceProps> = ({ isOpen, onClose, content, theme }) => {
  const [copied, setCopied] = useState(false);
  const [downloading, setDownloading] = useState(false);

  // Statistics
  const stats = useMemo(() => {
    const text = content || '';
    const words = text.trim() === '' ? 0 : text.trim().split(/\s+/).length;
    const chars = text.length;
    const readingTime = Math.max(1, Math.ceil(words / 200));
    return { words, chars, readingTime };
  }, [content]);

  const docId = useMemo(() => {
    const date = new Date().toISOString().split('T')[0];
    const random = Math.floor(Math.random() * 1000).toString().padStart(3, '0');
    return `DOC-${date}-${random}`;
  }, [isOpen]);

  const handleCopy = () => {
    navigator.clipboard.writeText(content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownload = async () => {
    setDownloading(true);
    try {
      const filename = `GEngine_${docId.replace(/-/g, '_')}.md`;
      await (window as any).electronAPI.saveFile({ content, filename });
    } catch (err) {
      console.error('Download failed:', err);
    } finally {
      setTimeout(() => setDownloading(false), 1000);
    }
  };

  const handleDragStart = (e: React.MouseEvent) => {
    if ((e.target as HTMLElement).closest('button')) return;
    window.electronAPI.startDrag({ x: e.clientX, y: e.clientY });

    const handleMouseUp = () => {
      window.electronAPI.stopDrag();
      window.removeEventListener('mouseup', handleMouseUp);
    };
    window.addEventListener('mouseup', handleMouseUp);
  };

  React.useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[200] flex items-center justify-center p-8 pointer-events-none"
        >
          {/* Main Viewer Shell */}
          <motion.div
            initial={{ scale: 0.95, opacity: 0, y: 20 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.95, opacity: 0, y: 10 }}
            className={`w-full max-w-[860px] h-full flex flex-col overflow-hidden deep-ambient-shadow rounded-2xl pointer-events-auto paper-grain transition-colors duration-500`}
            style={{ 
               backgroundColor: theme === 'dark' ? '#0f0f0f' : '#ffffff',
               border: theme === 'dark' ? '1px solid rgba(255,255,255,0.08)' : '1px solid rgba(0,0,0,0.05)'
            }}
          >
            {/* Header: Metadata & Controls */}
            <div 
              onMouseDown={handleDragStart}
              className="h-16 flex items-center justify-between px-6 cursor-move select-none" 
            >
              <div className="flex flex-col">
                <div className="flex items-center gap-2 text-neural-cyan opacity-80 mb-0.5">
                  <FileCode size={14} />
                  <span className="text-[10px] font-bold tracking-[0.2em] font-mono">{docId}</span>
                </div>
                <div className="text-[9px] opacity-30 uppercase font-bold tracking-tighter">
                  {new Date().toLocaleDateString('vi-VN', { day: '2-digit', month: 'long', year: 'numeric' })}
                </div>
              </div>

              <div className="flex items-center gap-2">
                <div className="flex items-center bg-black/10 dark:bg-white/5 rounded-full p-1 gap-1">
                  <button 
                    onClick={handleDownload}
                    className="p-2 rounded-full hover:bg-white/10 transition-all text-white/40 hover:text-neural-cyan group relative"
                    title="Export Markdown"
                  >
                    <Download size={16} className={downloading ? 'animate-bounce' : ''} />
                  </button>
                  <button 
                    onClick={handleCopy}
                    className="p-2 rounded-full hover:bg-white/10 transition-all text-white/40 hover:text-white"
                    title="Copy Content"
                  >
                    {copied ? <Check size={16} className="text-emerald-500" /> : <Copy size={16} />}
                  </button>
                </div>
                <div className="w-[1px] h-4 bg-white/10 mx-1" />
                <button 
                  onClick={onClose}
                  className="p-2.5 rounded-full bg-red-500/10 hover:bg-red-500 text-red-500 hover:text-white transition-all shadow-sm"
                  title="Close Reader"
                >
                  <X size={18} />
                </button>
              </div>
            </div>

            {/* Content Area */}
            <div className="flex-1 overflow-y-auto px-12 py-8 scrollbar-hide">
              <div className="max-w-[680px] mx-auto">
                <div className="prose-clean">
                  <Suspense fallback={<div className="whitespace-pre-wrap">{content}</div>}>
                    <MarkdownRenderer content={content} theme={theme} />
                  </Suspense>
                </div>
              </div>
            </div>
            
            {/* Professional Status Bar (Footer) */}
            <div 
              className="h-10 border-t flex items-center justify-between px-6 select-none" 
              style={{ borderColor: theme === 'dark' ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.03)' }}
            >
               <div className="flex items-center gap-6 text-[10px] font-bold uppercase tracking-widest opacity-25">
                  <div className="flex items-center gap-2">
                    <Hash size={12} strokeWidth={3} />
                    <span>{stats.words} WORDS</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Clock size={12} strokeWidth={3} />
                    <span>{stats.readingTime}M READ</span>
                  </div>
               </div>
               
               <div className="text-[10px] font-bold uppercase tracking-[0.2em] opacity-10">
                  GEngine Systems v1.0
               </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
