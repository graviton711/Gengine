import React, { useState, useRef, useEffect, Suspense, lazy } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Send, 
  Plus, 
  Trash2, 
  User,
  Zap,
  ChevronDown,
  Eye,
  Sun,
  Moon,
  X,
  FileText,
  Image as ImageIcon,
  MoreVertical,
  LogOut,
  Check,
  Library
} from 'lucide-react';
import { MiniCore } from './MiniCore';
// Lazy: keeps react-markdown + KaTeX + syntax highlighting out of the main bundle.
const MarkdownRenderer = lazy(() => import('./MarkdownRenderer').then(m => ({ default: m.MarkdownRenderer })));
import { ConversationSidebar } from './ConversationSidebar';

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
}

interface ChatMessageProps {
  msg: Message;
  index: number;
  onDeleteMessage: (id: string) => void;
  onQuickLook: (content: string) => void;
  theme: 'light' | 'dark';
}

const ChatMessage = React.memo(({ msg, index, onDeleteMessage, onQuickLook, theme }: ChatMessageProps) => {
  return (
    <motion.div
      layout
      key={msg.id}
      initial={{ opacity: 0, y: 10, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{
        opacity: 0,
        scale: 0.9,
        x: msg.role === 'user' ? 20 : -20,
        transition: { duration: 0.2 }
      }}
      transition={{
        type: "spring",
        damping: 20,
        stiffness: 120,
        delay: index === 0 ? 0 : index * 0.05 // Adjusted delay logic for memoized component
      }}
      className={`flex gap-2.5 items-start group ${msg.role === 'user' ? 'flex-row-reverse' : ''}`}
    >
      <div className="shrink-0 mt-0.5">
          {msg.role === 'user' ? (
            <div className="h-5 w-5 rounded-full bg-white/10 flex items-center justify-center border border-white/20 text-white/40">
              <User size={10} />
            </div>
          ) : (
            <MiniCore size={18} isThinking={false} />
          )}
      </div>

      <div className={`flex flex-col max-w-[78%] ${msg.role === 'user' ? 'items-end' : 'items-start'} relative`}>
          <div className={`px-4 py-2.5 text-[12px] leading-relaxed relative group/bubble ${msg.role === 'user' ? 'message-bubble-user' : 'message-bubble-gengine'}`}>
            <Suspense fallback={<div className="whitespace-pre-wrap">{msg.content}</div>}>
              <MarkdownRenderer content={msg.content} theme={theme} />
            </Suspense>

          <div className={`absolute top-0 ${msg.role === 'user' ? '-left-10' : '-right-10'} flex flex-col gap-2 opacity-0 group-hover/bubble:opacity-100 transition-all`}>
            <button
              onClick={() => onDeleteMessage(msg.id)}
              className="p-1.5 rounded-full bg-red-500/20 hover:bg-red-500/40 text-red-400 hover:text-red-300 transition-all cursor-pointer"
              title="Delete message"
              aria-label="Delete message"
            >
              <Trash2 size={12} />
            </button>

            {msg.role === 'assistant' && msg.content.length > 50 && (
              <button
                onClick={() => onQuickLook(msg.content)}
                className="p-1.5 rounded-full bg-white/5 hover:bg-white/10 text-white/20 hover:text-white/60 transition-all cursor-pointer"
                title="Quick Look"
                aria-label="Quick Look"
              >
                <Eye size={12} />
              </button>
            )}
          </div>
        </div>
      </div>
    </motion.div>
  );
});

ChatMessage.displayName = 'ChatMessage';

interface ChatInterfaceProps {
  messages: Message[];
  isTyping: boolean;
  onSend: (message: string) => void;
  onClear: () => void;
  onDeleteMessage: (id: string) => void;
  onCollapse: () => void;
  onQuickLook: (content: string) => void;
  theme: 'light' | 'dark';
  onSetTheme: (theme: 'light' | 'dark') => void;
  onSendWithFile?: (message: string, file: any) => void;
  onToast?: (message: string) => void;
  onQuit?: () => void;
  autoStart?: boolean;
  onToggleAutoStart?: () => void;
  apiConfig: {
    apiEndpoint: string;
    apiToken: string;
    chatModel: string;
    extractionModel: string;
    embeddingModel: string;
  };
  onSaveAPIConfig: (config: { apiEndpoint: string; apiToken: string; chatModel: string; extractionModel: string; embeddingModel: string }) => void;
  isHistoryOpen: boolean;
  onToggleHistory: () => void;
  historySummaries: any[];
  activeConversationId: string | null;
  onSelectConversation: (id: string) => void;
  onNewChat: () => void;
  onDeleteConversation: (id: string) => void;
}

export const ChatInterface: React.FC<ChatInterfaceProps> = ({
  messages,
  isTyping,
  onSend,
  onClear,
  onDeleteMessage,
  onCollapse,
  onQuickLook,
  theme,
  onSetTheme,
  onSendWithFile,
  onToast,
  onQuit,
  autoStart,
  onToggleAutoStart,
  apiConfig,
  onSaveAPIConfig,
  isHistoryOpen,
  onToggleHistory,
  historySummaries,
  activeConversationId,
  onSelectConversation,
  onNewChat,
  onDeleteConversation
}) => {
  const [input, setInput] = useState('');
  const [isFocused, setIsFocused] = useState(false);
  const [selectedFile, setSelectedFile] = useState<any>(null);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  
  const [tempEndpoint, setTempEndpoint] = useState(apiConfig.apiEndpoint);
  const [tempToken, setTempToken] = useState(apiConfig.apiToken);
  const [tempChatModel, setTempChatModel] = useState(apiConfig.chatModel ?? '');
  const [tempExtractionModel, setTempExtractionModel] = useState(apiConfig.extractionModel ?? '');
  const [tempEmbeddingModel, setTempEmbeddingModel] = useState(apiConfig.embeddingModel ?? '');
  const [isSavingConfig, setIsSavingConfig] = useState(false);

  // Sync temp state with incoming props
  useEffect(() => {
    setTempEndpoint(apiConfig.apiEndpoint);
    setTempToken(apiConfig.apiToken);
    setTempChatModel(apiConfig.chatModel ?? '');
    setTempExtractionModel(apiConfig.extractionModel ?? '');
    setTempEmbeddingModel(apiConfig.embeddingModel ?? '');
  }, [apiConfig]);
  const scrollRef = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Smart Auto-expanding Textarea logic
  useEffect(() => {
    const textarea = textareaRef.current;
    if (textarea) {
      textarea.style.height = '20px';
      if (textarea.scrollHeight > 20) {
        const newHeight = Math.min(textarea.scrollHeight, 120);
        textarea.style.height = `${newHeight}px`;
        textarea.style.overflow = textarea.scrollHeight > 120 ? 'auto' : 'hidden';
      } else {
        textarea.style.overflow = 'hidden';
      }
    }
  }, [input]);

  const handleSend = React.useCallback(() => {
    if (input.trim() || selectedFile) {
      if (onSendWithFile) {
        onSendWithFile(input, selectedFile);
      } else {
        onSend(input);
      }
      setInput('');
      setSelectedFile(null);
    }
  }, [input, selectedFile, onSend, onSendWithFile]);

  const memoizedOnDelete = React.useCallback((id: string) => {
    onDeleteMessage(id);
  }, [onDeleteMessage]);

  const memoizedOnQuickLook = React.useCallback((content: string) => {
    onQuickLook(content);
  }, [onQuickLook]);

  useEffect(() => {
    const container = scrollRef.current;
    if (container) {
      const isAtBottom = container.scrollHeight - container.scrollTop <= container.clientHeight + 100;
      if (isAtBottom || messages.length <= 1) {
        requestAnimationFrame(() => {
          container.scrollTo({
            top: container.scrollHeight,
            behavior: 'smooth'
          });
        });
      }
    }
  }, [messages.length, isTyping, activeConversationId]);

  // Force scroll to bottom immediately on conversation switch
  useEffect(() => {
    const container = scrollRef.current;
    if (container) {
      container.scrollTo({ top: container.scrollHeight, behavior: 'auto' });
    }
  }, [activeConversationId]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (isMenuOpen) {
          setIsMenuOpen(false);
        } else {
          onCollapse();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isMenuOpen, onCollapse]);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      const target = event.target as Node;
      if (
        isMenuOpen &&
        !menuRef.current?.contains(target)
      ) {
        setIsMenuOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [isMenuOpen]);

  const toggleMenu = React.useCallback(() => {
    setIsMenuOpen(prev => !prev);
  }, []);

  const handleFileSelect = async () => {
    try {
      const file = await (window as any).electronAPI.selectFile();
      if (file) {
        if (file.error) {
          if (onToast) onToast(file.error);
          return;
        }
        setSelectedFile(file);
      }
    } catch (err) {
      console.error('File selection error:', err);
    }
  };

  const handlePaste = async (e: React.ClipboardEvent) => {
    const items = e.clipboardData.items;
    for (let i = 0; i < items.length; i++) {
      if (items[i].type.indexOf('image') !== -1) {
        const file = items[i].getAsFile();
        if (file) {
          // Senior Logic: Check file size (limit 10MB)
          if (file.size > 10 * 1024 * 1024) {
            if (onToast) onToast('Hình ảnh quá lớn (Giới hạn 10MB)');
            return;
          }

          const reader = new FileReader();
          reader.onload = (event) => {
            const content = event.target?.result as string;
            setSelectedFile({
              name: `pasted-image-${Date.now()}.png`,
              path: '',
              type: 'image',
              content: content
            });
          };
          reader.readAsDataURL(file);
          break;
        }
      }
    }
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
      className="premium-glass w-[320px] h-[480px] rounded-[24px] flex flex-col relative !overflow-visible"
    >
      {/* Animated Aurora Background - Clipped specifically */}
      <div className="absolute inset-0 rounded-[24px] overflow-hidden pointer-events-none z-0">
        <div className="aurora-bg" />
      </div>

      {/* 1. Header Area - Outside overflow-hidden for Menu Pop-out */}
      <div 
        className="h-[50px] flex items-center justify-between px-4 shrink-0 cursor-move border-b border-white/[0.05] rounded-t-[24px] z-[101] relative"
        style={{ WebkitAppRegion: 'drag' } as any}
      >
        <div className="flex items-center gap-3">
          <button 
            onClick={onToggleHistory}
            className={`p-1.5 rounded-lg transition-all ${isHistoryOpen ? 'bg-neural-cyan/20 text-neural-cyan' : 'bg-white/5 hover:bg-white/10 text-white/40 hover:text-white'}`}
            title="Conversation Library"
            style={{ WebkitAppRegion: 'no-drag' } as any}
          >
            <Library size={14} />
          </button>
          
          <div className="flex items-center gap-2">
            <MiniCore size={20} isThinking={isTyping} />
            <div className="flex flex-col">
              <span className="text-[10px] font-black uppercase tracking-[0.2em] leading-none" style={{ color: 'var(--text-main)' }}>GEngine</span>
              <span className="text-[7px] font-bold opacity-30 uppercase tracking-[0.1em] mt-1">Core active</span>
            </div>
          </div>
        </div>

        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.3 }}
          className="flex items-center gap-2"
          style={{ WebkitAppRegion: 'no-drag' } as any}
        >
          <button 
            onClick={() => onSetTheme(theme === 'light' ? 'dark' : 'light')} 
            className="figma-btn-ghost p-2 rounded-xl" 
            title={theme === 'light' ? 'Switch to Dark Mode' : 'Switch to Light Mode'}
            aria-label={theme === 'light' ? 'Switch to Dark Mode' : 'Switch to Light Mode'}
          >
            {theme === 'light' ? <Moon size={16} /> : <Sun size={16} />}
          </button>

          <div className="relative w-8 h-8 flex-shrink-0" ref={menuRef}>
            <button
              onClick={toggleMenu}
              className={`figma-btn-ghost w-full h-full flex items-center justify-center p-1.5 rounded-xl transition-all ${isMenuOpen ? 'bg-white/10' : ''}`}
              title="More Options"
              aria-label="Open menu"
            >
              <MoreVertical size={16} />
            </button>

            <AnimatePresence>
              {isMenuOpen && (
                <motion.div
                  initial={{ opacity: 0, y: 5, scale: 0.95 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 3, scale: 0.95 }}
                  className="absolute top-full right-0 mt-2 w-56 min-w-[224px] premium-glass border border-white/20 rounded-xl z-[999] shadow-[0_15px_35px_rgba(0,0,0,0.5)] backdrop-blur-3xl pt-1.5 pb-1.5"
                  style={{
                    backgroundColor: 'rgba(15, 23, 42, 0.98)',
                    transformOrigin: 'top right'
                  }}
                >
                  <div className="px-4 py-2 mb-1">
                    <p className="text-[9px] font-bold text-neural-cyan/60 uppercase tracking-widest mb-3">Brain Link</p>
                    
                    <div className="space-y-3">
                      <div className="space-y-1">
                        <label className="text-[8px] uppercase tracking-tighter opacity-40 ml-1">Endpoint</label>
                        <input
                          type="text"
                          value={tempEndpoint}
                          onChange={(e) => setTempEndpoint(e.target.value)}
                          placeholder="API Endpoint..."
                          className="w-full bg-white/5 border border-white/10 rounded-lg px-2.5 py-1.5 text-[10px] outline-none focus:border-neural-cyan/50 transition-all"
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="text-[8px] uppercase tracking-tighter opacity-40 ml-1">Access Token</label>
                        <input
                          type="password"
                          value={tempToken}
                          onChange={(e) => setTempToken(e.target.value)}
                          placeholder="API Token..."
                          className="w-full bg-white/5 border border-white/10 rounded-lg px-2.5 py-1.5 text-[10px] outline-none focus:border-neural-vibrant/50 transition-all font-mono"
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="text-[8px] uppercase tracking-tighter opacity-40 ml-1">Chat model</label>
                        <input
                          type="text"
                          value={tempChatModel}
                          onChange={(e) => setTempChatModel(e.target.value)}
                          placeholder="gemini-3.8-flash"
                          className="w-full bg-white/5 border border-white/10 rounded-lg px-2.5 py-1.5 text-[10px] outline-none focus:border-neural-cyan/50 transition-all font-mono"
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="text-[8px] uppercase tracking-tighter opacity-40 ml-1">Extraction model</label>
                        <input
                          type="text"
                          value={tempExtractionModel}
                          onChange={(e) => setTempExtractionModel(e.target.value)}
                          placeholder="gemini-3.5-flash-lite"
                          className="w-full bg-white/5 border border-white/10 rounded-lg px-2.5 py-1.5 text-[10px] outline-none focus:border-neural-cyan/50 transition-all font-mono"
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="text-[8px] uppercase tracking-tighter opacity-40 ml-1">Embedding model</label>
                        <input
                          type="text"
                          value={tempEmbeddingModel}
                          onChange={(e) => setTempEmbeddingModel(e.target.value)}
                          placeholder="gemini-embedding-2"
                          className="w-full bg-white/5 border border-white/10 rounded-lg px-2.5 py-1.5 text-[10px] outline-none focus:border-neural-cyan/50 transition-all font-mono"
                        />
                      </div>

                      <button
                        onClick={async () => {
                          setIsSavingConfig(true);
                          await onSaveAPIConfig({
                            apiEndpoint: tempEndpoint,
                            apiToken: tempToken,
                            chatModel: tempChatModel.trim() || 'gemini-3.8-flash',
                            extractionModel: tempExtractionModel.trim() || 'gemini-3.5-flash-lite',
                            embeddingModel: tempEmbeddingModel.trim() || 'gemini-embedding-2'
                          });
                          setTimeout(() => {
                             setIsSavingConfig(false);
                             setIsMenuOpen(false);
                          }, 600);
                        }}
                        disabled={isSavingConfig}
                        className={`w-full py-1.5 rounded-lg text-[9px] font-bold uppercase tracking-wider transition-all flex items-center justify-center gap-2 ${
                           isSavingConfig 
                           ? 'bg-green-500/20 text-green-400' 
                           : 'bg-neural-cyan/20 hover:bg-neural-cyan/30 text-neural-cyan hover:text-white'
                        }`}
                      >
                        {isSavingConfig ? <Check size={10} /> : <Zap size={10} />}
                        {isSavingConfig ? 'Linked' : 'Sync Link'}
                      </button>
                    </div>
                  </div>

                  <div className="h-[1px] bg-white/10 mx-2 mb-1" />

                  <button
                    onClick={() => {
                      onClear();
                      setIsMenuOpen(false);
                    }}
                    className="w-full flex items-center gap-2.5 px-4 py-2 text-[10.5px] font-medium hover:bg-white/10 transition-colors text-left rounded-t-xl whitespace-nowrap"
                    style={{ color: 'var(--text-main)' }}
                  >
                    <Trash2 size={13} className="text-red-400" />
                    <span>Clear Memory</span>
                  </button>

                  <div className="h-[1px] bg-white/10 mx-2" />

                  <button
                    onClick={() => {
                      if (onToggleAutoStart) onToggleAutoStart();
                    }}
                    className="w-full flex items-center justify-between px-4 py-2 text-[10.5px] font-medium hover:bg-white/10 transition-colors text-left"
                    style={{ color: 'var(--text-main)' }}
                  >
                    <span className="flex items-center gap-2.5 whitespace-nowrap">
                      <div
                        className={`w-3.5 h-3.5 rounded border-2 transition-all flex items-center justify-center shrink-0 ${
                          autoStart
                            ? 'bg-blue-500 border-blue-500'
                            : 'border-white/30 bg-white/5'
                        }`}
                      >
                        {autoStart && <Check size={7} className="text-white" strokeWidth={6} />}
                      </div>
                      <span className="leading-none text-[10.5px]">Start with Windows</span>
                    </span>
                  </button>

                  <div className="h-[1px] bg-white/10 mx-2" />

                  <button
                    onClick={() => {
                        if (onQuit) onQuit();
                        setIsMenuOpen(false);
                    }}
                    className="w-full flex items-center gap-2.5 px-4 py-2 text-[10.5px] font-medium hover:bg-red-500/20 transition-colors text-left rounded-b-xl whitespace-nowrap"
                    style={{ color: 'var(--text-main)' }}
                  >
                    <LogOut size={13} className="text-orange-400" />
                    <span>Shut Down</span>
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <div className="w-[1px] h-4 bg-white/10 mx-1" />
          <button 
            onClick={onCollapse} 
            className="bg-white/10 hover:bg-white/20 p-2 rounded-xl transition-all" 
            style={{ color: 'var(--text-main)' }}
            aria-label="Collapse Chat"
          >
              <ChevronDown size={20} />
          </button>
        </motion.div>
      </div>

      {/* 2. Main Body with Sidebar integration */}
      <div className="flex-1 flex overflow-hidden relative rounded-b-[24px]">
        <ConversationSidebar
          isOpen={isHistoryOpen}
          activeId={activeConversationId}
          history={historySummaries}
          onSelect={onSelectConversation}
          onNewChat={onNewChat}
          onDelete={onDeleteConversation}
          theme={theme}
        />

        <motion.div
          layout
          transition={{ type: 'spring', damping: 25, stiffness: 200 }}
          className="flex-1 flex flex-col overflow-hidden relative"
        >
          {/* Subtle click-to-close overlay when sidebar is open */}
          <AnimatePresence>
            {isHistoryOpen && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 0.4 }}
                exit={{ opacity: 0 }}
                onClick={onToggleHistory}
                className="absolute inset-0 z-[50] cursor-pointer bg-black"
              />
            )}
          </AnimatePresence>

          <div 
            key={activeConversationId || 'new'}
            ref={scrollRef}
            className="flex-1 overflow-y-auto overflow-x-auto p-4 space-y-4 scroll-smooth scrollbar-hide"
          >
            <AnimatePresence mode="popLayout">
              {messages.length === 0 ? (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="h-full flex flex-col items-center justify-center text-center opacity-20"
                >
                  <MiniCore size={40} isThinking={true} />
                  <p className="mt-3 text-[9px] font-bold uppercase tracking-[0.2em]" style={{ color: 'var(--text-main)' }}>Neural Link</p>
                </motion.div>
              ) : (
                messages.map((msg, index) => (
                    <ChatMessage
                      key={msg.id}
                      msg={msg}
                      index={index}
                      onDeleteMessage={memoizedOnDelete}
                      onQuickLook={memoizedOnQuickLook}
                      theme={theme}
                    />
                ))
              )}
              
              {isTyping && (
                <motion.div
                    layout
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: 10, transition: { duration: 0.2 } }}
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
            <AnimatePresence>
              {selectedFile && (
                <motion.div
                  initial={{ opacity: 0, y: 10, scale: 0.95 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 5, scale: 0.95 }}
                  className="mb-2 p-2 rounded-xl flex items-center gap-3 border"
                  style={{ 
                    backgroundColor: 'var(--bubble-gengine-bg)', 
                    borderColor: 'var(--glass-border)',
                    color: 'var(--text-main)' 
                  }}
                >
                  <div className="w-8 h-8 rounded-lg bg-neural-cyan/10 flex items-center justify-center text-neural-cyan">
                    {selectedFile.type === 'image' ? <ImageIcon size={16} /> : <FileText size={16} />}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-[10px] font-bold truncate">{selectedFile.name}</p>
                    <p className="text-[8px] opacity-40 uppercase tracking-tighter">{selectedFile.type}</p>
                  </div>
                  <button 
                    onClick={() => setSelectedFile(null)}
                    className="p-1.5 rounded-full hover:bg-white/10 opacity-40 hover:opacity-100 transition-all"
                    aria-label="Remove attached file"
                  >
                    <X size={14} />
                  </button>
                </motion.div>
              )}
            </AnimatePresence>

            <motion.div
              layout
              initial={false}
              animate={{ 
                borderColor: isFocused ? 'var(--color-neural-cyan)' : 'var(--glass-border)',
                backgroundColor: isFocused ? 'rgba(255, 255, 255, 0.05)' : 'var(--input-bg-inner)',
                borderRadius: input.split('\n').length > 1 || input.length > 50 ? '20px' : '9999px'
              }}
              transition={{ duration: 0.2 }}
              className="neural-input-capsule group"
            >
              <div className="flex items-center gap-2 px-1.5 py-1">
                <button 
                  onClick={handleFileSelect}
                  className="text-white/30 hover:text-neural-cyan transition-colors p-1" 
                  title="Add content"
                  aria-label="Attach file"
                >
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
                  onPaste={handlePaste}
                  onFocus={() => setIsFocused(true)}
                  onBlur={() => setIsFocused(false)}
                  spellCheck={false}
                  placeholder="Sync..."
                  className="bg-transparent border-none outline-none flex-1 text-[12px] placeholder:opacity-30 scrollbar-hide resize-none"
                  style={{ 
                    color: 'var(--text-main)', 
                    caretColor: 'var(--color-neural-cyan)',
                    padding: 0,
                    margin: 0,
                    lineHeight: '20px',
                    overflow: 'hidden'
                  }}
                />
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={handleSend}
                  disabled={!input.trim() && !selectedFile}
                  className="h-7 w-7 flex items-center justify-center rounded-full disabled:opacity-20 transition-all shadow-lg"
                  style={{ backgroundColor: 'var(--text-main)', color: theme === 'light' ? 'white' : 'black' }}
                  aria-label="Send message"
                >
                  <Send size={14} />
                </motion.button>
              </div>
            </motion.div>
            <div className="mt-2.5 flex items-center justify-center gap-3 text-[8px] font-bold uppercase tracking-widest leading-none opacity-20" style={{ color: 'var(--text-main)' }}>
                <span>Quantum Link</span>
                <span>v3.1</span>
            </div>
            </div>
          </motion.div>
        </div>
      </motion.div>
  );
};
