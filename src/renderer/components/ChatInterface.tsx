import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Send,
  Plus,
  Trash2,
  User,
  Zap,
  ChevronDown,
  Eye,
  Copy,
  Check
} from 'lucide-react';
import { MiniCore } from './MiniCore';
import { MarkdownRenderer } from './MarkdownRenderer';

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
}

interface ChatInterfaceProps {
  messages: Message[];
  isTyping: boolean;
  onSend: (message: string) => void;
  onClear: () => void;
  onCollapse: () => void;
  onQuickLook: (content: string) => void;
}

export const ChatInterface: React.FC<ChatInterfaceProps> = ({
  messages,
  isTyping,
  onSend,
  onClear,
  onCollapse,
  onQuickLook
}) => {
  const [input, setInput] = useState('');
  const scrollRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTo({
        top: scrollRef.current.scrollHeight,
        behavior: 'smooth'
      });
    }
  }, [messages, isTyping]);

  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = `${textareaRef.current.scrollHeight}px`;
    }
  }, [input]);

  const handleSend = () => {
    if (input.trim()) {
      onSend(input);
      setInput('');
    }
  };

  const copyToClipboard = async (text: string, id: string) => {
    await navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.98, y: 10 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.98, y: 10 }}
      transition={{
        type: "spring",
        damping: 30,
        stiffness: 200,
        mass: 1,
        exit: { type: "tween", ease: [0.32, 0, 0.67, 0], duration: 0.2 }
      }}
      className="premium-glass w-[320px] h-[480px] rounded-[16px] flex flex-col overflow-hidden relative"
    >
      {/* Animated Aurora Background */}
      <div className="aurora-bg" />

      {/* Content Wrapper */}
      <motion.div
        className="flex-1 flex flex-col overflow-hidden relative"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.1, duration: 0.4, ease: "easeOut" }}
      >
          {/* Ultra-Slim Header */}
          <div
            className="h-[44px] flex items-center justify-between px-4 shrink-0 cursor-move border-b border-white/[0.05]"
            style={{ WebkitAppRegion: 'drag' } as any}
          >
            <div className="flex items-center gap-2">
              <MiniCore size={24} isThinking={isTyping} />
              <motion.div
                initial={{ opacity: 0, x: -5 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.2, duration: 0.3 }}
                className="flex flex-col"
              >
                <span className="text-[12px] font-bold text-white tracking-tight leading-none mb-0.5">Jarvis</span>
                <div className="flex items-center gap-1 opacity-50">
                    <div className={`w-1 h-1 rounded-full ${isTyping ? 'bg-neural-cyan animate-pulse' : 'bg-emerald-500'}`} />
                    <span className="text-[8px] text-white font-bold uppercase tracking-widest">
                        {isTyping ? 'Syncing' : 'Active'}
                    </span>
                </div>
              </motion.div>
            </div>

            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.3 }}
              className="flex items-center gap-2"
              style={{ WebkitAppRegion: 'no-drag' } as any}
            >
                <button onClick={onClear} className="figma-btn-ghost p-2 rounded-xl" title="Clear Memory">
                  <Trash2 size={16} />
                </button>
                <div className="w-[1px] h-4 bg-white/10 mx-1" />
                <button onClick={onCollapse} className="bg-white/10 hover:bg-white/20 p-2 rounded-xl transition-all text-white">
                   <ChevronDown size={20} />
                </button>
            </motion.div>
          </div>

          {/* Message Area */}
          <div className="flex-1 flex flex-col overflow-hidden">
              <div 
                ref={scrollRef}
                className="flex-1 overflow-y-auto p-4 space-y-4 scroll-smooth scrollbar-hide"
              >
                <AnimatePresence mode="popLayout">
                  {messages.length === 0 ? (
                    <motion.div
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      className="h-full flex flex-col items-center justify-center text-center px-6"
                    >
                      <MiniCore size={40} isThinking={true} />
                      <p className="mt-3 text-[10px] font-bold text-white uppercase tracking-[0.2em] opacity-40">Neural Link Established</p>

                      <div className="grid grid-cols-2 gap-2 mt-6 w-full max-w-[240px]">
                        {[
                          { label: 'Optimize Workflow', prompt: 'How can I optimize my daily workflow?' },
                          { label: 'Analyze Code', prompt: 'Can you help me analyze some code?' },
                          { label: 'Quick Summary', prompt: 'Give me a quick summary of the latest AI trends.' },
                          { label: 'System Check', prompt: 'Run a system diagnostic check.' },
                        ].map((suggestion, i) => (
                          <button
                            key={i}
                            onClick={() => { setInput(suggestion.prompt); }}
                            className="p-2 text-[9px] text-white/40 hover:text-white/80 bg-white/[0.03] border border-white/5 rounded-lg transition-all hover:bg-white/[0.07] hover:border-white/10 text-center"
                          >
                            {suggestion.label}
                          </button>
                        ))}
                      </div>
                    </motion.div>
                  ) : (
                    messages.map((msg, index) => (
                        <motion.div
                          layout
                          key={msg.id}
                          initial={{ opacity: 0, y: 10, scale: 0.98 }}
                          animate={{ opacity: 1, y: 0, scale: 1 }}
                          transition={{
                            type: "spring",
                            damping: 20,
                            stiffness: 120,
                            delay: index === messages.length - 1 ? 0 : index * 0.05
                          }}
                          className={`flex gap-2.5 items-start ${msg.role === 'user' ? 'flex-row-reverse' : ''}`}
                        >
                          <div className="shrink-0 mt-0.5">
                            {msg.role === 'user' ? (
                              <div className="h-5 w-5 rounded-full bg-white/10 flex items-center justify-center border border-white/20 text-white/40">
                                 <User size={10} />
                              </div>
                            ) : (
                              <MiniCore size={18} isThinking={isTyping && index === messages.length - 1} />
                            )}
                          </div>
                          
                          <div className={`flex flex-col max-w-[85%] ${msg.role === 'user' ? 'items-end' : 'items-start'}`}>
                            <div className={`px-4 py-2 text-[12px] leading-relaxed relative group ${msg.role === 'user' ? 'message-bubble-user' : 'message-bubble-jarvis'}`}>
                              <MarkdownRenderer content={msg.content} />

                              {msg.role === 'assistant' && (
                                <div className="absolute -right-10 top-0 flex flex-col gap-1 opacity-0 group-hover:opacity-100 transition-all duration-200">
                                  <button
                                    onClick={() => copyToClipboard(msg.content, msg.id)}
                                    className="p-1.5 rounded-full bg-white/5 hover:bg-white/10 text-white/20 hover:text-white/60 transition-all cursor-pointer"
                                    title="Copy"
                                  >
                                    {copiedId === msg.id ? <Check size={12} className="text-emerald-400" /> : <Copy size={12} />}
                                  </button>
                                  {msg.content.length > 50 && (
                                    <button
                                      onClick={() => onQuickLook(msg.content)}
                                      className="p-1.5 rounded-full bg-white/5 hover:bg-white/10 text-white/20 hover:text-white/60 transition-all cursor-pointer"
                                      title="Quick Look"
                                    >
                                      <Eye size={12} />
                                    </button>
                                  )}
                                </div>
                              )}
                            </div>
                          </div>
                        </motion.div>
                    ))
                  )}
                  
                  {isTyping && (
                    <motion.div
                        layout
                        initial={{ opacity: 0, x: -10 }}
                        animate={{ opacity: 1, x: 0 }}
                        className="flex gap-4 items-center pl-1"
                    >
                        <div className="flex gap-1.5">
                            <motion.div animate={{ opacity: [0.3, 1, 0.3] }} transition={{ repeat: Infinity, duration: 1 }} className="w-1.5 h-1.5 bg-neural-cyan rounded-full" />
                            <motion.div animate={{ opacity: [0.3, 1, 0.3] }} transition={{ repeat: Infinity, duration: 1, delay: 0.2 }} className="w-1.5 h-1.5 bg-neural-vibrant rounded-full" />
                            <motion.div animate={{ opacity: [0.3, 1, 0.3] }} transition={{ repeat: Infinity, duration: 1, delay: 0.4 }} className="w-1.5 h-1.5 bg-white rounded-full" />
                        </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* Ultra-Slim Input Area */}
              <div className="px-4 pb-3 pt-0.5">
                <div className="neural-input-container group focus-within:ring-1 ring-white/10 transition-all duration-300">
                  <div className="flex items-end gap-2 px-2.5 py-2">
                    <button className="text-white/20 hover:text-neural-cyan transition-colors mb-1">
                        <Plus size={16} />
                    </button>
                    <textarea
                      ref={textareaRef}
                      rows={1}
                      value={input}
                      onChange={(e) => setInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && !e.shiftKey) {
                          e.preventDefault();
                          handleSend();
                        }
                      }}
                      placeholder="Sync..."
                      className="bg-transparent border-none outline-none flex-1 text-[12px] py-1 text-white placeholder:text-white/20 resize-none max-h-[120px] scrollbar-hide"
                    />
                    <motion.button
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                      onClick={handleSend}
                      disabled={!input.trim()}
                      className="figma-btn-primary h-7 w-7 flex items-center justify-center rounded-[6px] disabled:opacity-20 transition-all shadow-lg mb-1"
                    >
                      <Send size={14} />
                    </motion.button>
                  </div>
                </div>
                <div className="mt-2.5 flex items-center justify-center gap-3 text-[8px] font-bold text-white/10 uppercase tracking-widest leading-none">
                   <span>Quantum Link</span>
                   <span>v3.1</span>
                </div>
              </div>
          </div>
      </motion.div>
    </motion.div>
  );
};
